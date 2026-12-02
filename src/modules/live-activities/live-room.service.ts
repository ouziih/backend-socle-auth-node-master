import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { Op, Transaction } from 'sequelize'
import { AccessToken, ParticipantPermission, TrackSource } from 'livekit-server-sdk'
import { env, getLiveKitConfiguration } from '../../config/env.js'
import { liveKitClientUrl, liveKitRoomService, createRoomToken, LIVEKIT_MEDIA_LIMIT } from '../../config/livekit.js'
import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../shared/errors.js'
import { LiveActivity, LiveActivityResponse, LiveEngagementEvent, LiveParticipant, LiveScreenShareRequest, LiveSession } from './live.model.js'

export type LiveActor = { userId: string; role: 'admin' | 'teacher' | 'learner'; name?: string; email?: string }
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const token = () => randomBytes(32).toString('base64url')

export class LiveRoomService {
  async getPublicSession(slug: string) {
    const session = await LiveSession.findOne({ where: { publicSlug: slug } })
    if (!session || ['ended', 'cancelled'].includes(session.status)) throw new NotFoundError('Ce live n’accepte plus de visiteurs.')
    return { id: session.id, title: session.title, status: session.status, scheduled_at: session.scheduledAt }
  }

  async joinVisitor(slug: string, input: { name: string; email: string }) {
    const session = await LiveSession.findOne({ where: { publicSlug: slug } })
    if (!session || ['ended', 'cancelled'].includes(session.status)) throw new NotFoundError('Ce live n’accepte plus de visiteurs.')
    const waitingToken = token()
    const participant = await LiveParticipant.create({
      liveSessionId: session.id,
      userId: null,
      type: 'visitor',
      displayName: input.name,
      email: input.email.toLowerCase(),
      identity: randomUUID(),
      status: 'waiting',
      waitingTokenHash: hash(waitingToken),
      waitingTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      admissionTicketHash: null,
      admissionTicketExpiresAt: null,
      admissionTicketUsedAt: null,
      apiTokenHash: null,
      apiTokenExpiresAt: null,
      screenShareAllowed: false,
      joinedAt: null,
      leftAt: null,
    })
    return { participant_id: participant.id, waiting_token: waitingToken, status: 'waiting' as const }
  }

  async visitorWaitingStatus(participantId: string, waitingToken: string) {
    const participant = await LiveParticipant.findOne({ where: { id: participantId, waitingTokenHash: hash(waitingToken), waitingTokenExpiresAt: { [Op.gt]: new Date() } } })
    if (!participant) throw new UnauthorizedError('Le lien de salle d’attente est invalide ou expiré.')
    const session = await LiveSession.findByPk(participant.liveSessionId)
    if (!session || ['ended', 'cancelled'].includes(session.status)) return { status: 'closed' as const }
    if (participant.status !== 'admitted') return { status: participant.status }
    const ticket = token()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await participant.update({ admissionTicketHash: hash(ticket), admissionTicketExpiresAt: expiresAt, admissionTicketUsedAt: null })
    return { status: 'admitted' as const, ticket, expires_at: expiresAt }
  }

  async exchangeVisitorTicket(ticketValue: string) {
    const config = getLiveKitConfiguration()
    const participant = await sequelize.transaction(async (transaction: Transaction) => {
      const found = await LiveParticipant.findOne({
        where: {
          admissionTicketHash: hash(ticketValue),
          status: 'admitted',
          admissionTicketUsedAt: { [Op.is]: null },
          admissionTicketExpiresAt: { [Op.gt]: new Date() },
        },
        lock: transaction.LOCK.UPDATE,
        transaction,
      })
      if (!found) throw new UnauthorizedError('Le ticket d’admission est invalide, expiré ou déjà utilisé.')
      await found.update({ admissionTicketUsedAt: new Date() }, { transaction })
      return found
    })
    const session = await this.requireLiveSession(participant.liveSessionId)
    await this.assertRoomCapacity(session, participant.identity)
    const apiToken = token()
    await participant.update({
      status: 'joined',
      joinedAt: new Date(),
      leftAt: null,
      apiTokenHash: hash(apiToken),
      apiTokenExpiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
      waitingTokenHash: null,
      waitingTokenExpiresAt: null,
    })
    await this.record(session.id, participant.id, 'participant_joined', participant.type)
    const livekitToken = await createRoomToken({
      room: session.id,
      identity: participant.identity,
      participantId: participant.id,
      displayName: participant.displayName,
      canPublishScreen: participant.screenShareAllowed,
    })
    return {
      token: livekitToken,
      participant_api_token: apiToken,
      participant_id: participant.id,
      participant_type: 'visitor' as const,
      server_url: liveKitClientUrl(config.url),
      display_name: participant.displayName,
    }
  }

  async getActivitiesForVisitor(participant: LiveParticipant) {
    const session = await this.requireLiveSession(participant.liveSessionId)
    const rows = await LiveActivity.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] })
    const responses = await LiveActivityResponse.findAll({ where: { participantId: participant.id } })
    const byActivity = new Map(responses.map((response) => [response.activityId, response]))
    return rows.map((activity) => {
      const data = activity.toJSON() as Record<string, unknown>
      if (!activity.revealedAt) delete data.correctAnswers
      const response = byActivity.get(activity.id)
      if (response) {
        data.my_response = response.answer
        data.my_score = activity.revealedAt && response.isCorrect !== null ? (response.isCorrect ? 1 : 0) : null
      }
      return data
    })
  }

  async submitVisitorActivityResponse(participant: LiveParticipant, activityId: string, answer: string | number[]) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity || activity.liveSessionId !== participant.liveSessionId) throw new NotFoundError('Activité introuvable.')
    const session = await this.requireLiveSession(participant.liveSessionId)
    if (participant.status !== 'joined' || activity.status !== 'open') throw new BadRequestError('Cette activité n’accepte pas de réponse.')
    this.validateActivityAnswer(activity.type, activity.options, answer)
    const isCorrect = ['single_choice', 'multiple_choice', 'true_false'].includes(activity.type)
      ? this.answersMatch(activity.correctAnswers, answer as number[])
      : null
    const [record] = await LiveActivityResponse.findOrCreate({
      where: { activityId, participantId: participant.id },
      defaults: { activityId, userId: null, participantId: participant.id, answer, isCorrect },
    })
    if (JSON.stringify(record.answer) !== JSON.stringify(answer) || record.isCorrect !== isCorrect) await record.update({ answer, isCorrect })
    return { activity_id: activityId, submitted: true, score: activity.revealedAt && isCorrect !== null ? (isCorrect ? 1 : 0) : null }
  }

  async pollResultsForVisitor(participant: LiveParticipant, activityId: string) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity || activity.liveSessionId !== participant.liveSessionId || activity.type !== 'poll') throw new NotFoundError('Sondage introuvable.')
    await this.requireLiveSession(participant.liveSessionId)
    const responses = await LiveActivityResponse.findAll({ where: { activityId } })
    const counts = new Map<string, number>()
    for (const response of responses) {
      const index = Array.isArray(response.answer) ? response.answer[0] : undefined
      const option = typeof index === 'number' ? activity.options[index] : undefined
      if (option) counts.set(option, (counts.get(option) ?? 0) + 1)
    }
    return { response_count: responses.length, distribution: activity.options.map((option) => ({ option, count: counts.get(option) ?? 0 })) }
  }

  async issueParticipantToken(actor: LiveActor, sessionId: string, guestSlug?: string) {
    const session = await LiveSession.findByPk(sessionId)
    if (!session) throw new NotFoundError('Session introuvable.')
    if (session.status !== 'live') throw new BadRequestError('Cette session n’est pas en direct.')
    const course = await Course.findByPk(session.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    const user = await User.findByPk(actor.userId)
    const displayName = user?.name ?? 'Participant'
    let participantType: 'teacher' | 'admin' | 'member' | 'guest'
    if (actor.role === 'admin') participantType = 'admin'
    else if (actor.role === 'teacher') {
      if (session.teacherId !== actor.userId) throw new ForbiddenError('Cette salle appartient à un autre enseignant.')
      participantType = 'teacher'
    } else if (await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } })) {
      participantType = 'member'
    } else if (session.guestLearnersEnabled && guestSlug && guestSlug === session.guestSlug) {
      participantType = 'guest'
    } else {
      throw new ForbiddenError('Vous devez être inscrit au cours ou utiliser le lien apprenant invité.')
    }

    let participant = await LiveParticipant.findOne({ where: { liveSessionId: session.id, userId: actor.userId } })
    if (!participant) {
      participant = await LiveParticipant.create({
        liveSessionId: session.id, userId: actor.userId, type: participantType,
        displayName, email: actor.email ?? user?.email ?? null, identity: randomUUID(),
        status: 'joined', waitingTokenHash: null, waitingTokenExpiresAt: null, admissionTicketHash: null,
        admissionTicketExpiresAt: null, admissionTicketUsedAt: null, apiTokenHash: null,
        apiTokenExpiresAt: null, screenShareAllowed: false, joinedAt: new Date(), leftAt: null,
      })
    } else {
      if (participant.status === 'removed') throw new ForbiddenError('Vous avez été retiré de cette salle.')
      await participant.update({ type: participantType, status: 'joined', joinedAt: new Date(), leftAt: null })
    }
    await this.assertRoomCapacity(session, participant.identity)
    const isHost = participantType === 'teacher' || participantType === 'admin'
    const accessToken = await createRoomToken({
      room: session.id,
      identity: participant.identity,
      participantId: participant.id,
      displayName: participant.displayName,
      canPublishScreen: isHost || participant.screenShareAllowed,
      roomAdmin: isHost,
    })
    return {
      token: accessToken,
      participant_id: participant.id,
      participant_type: participantType,
      server_url: liveKitClientUrl(),
      display_name: participant.displayName,
      visitor_link: ['teacher', 'admin', 'member'].some((type) => type === participantType)
        ? `${env.FRONTEND_URL.replace(/\/$/, '')}/lives/visitor/${session.publicSlug}`
        : null,
      screen_share_allowed: isHost || participant.screenShareAllowed,
      session: { id: session.id, title: session.title, status: session.status, max_participants: session.maxParticipants },
    }
  }

  async startSession(actor: LiveActor, sessionId: string) {
    const session = await this.requireHost(actor, sessionId)
    if (session.status !== 'scheduled') throw new BadRequestError('Seule une session planifiée peut démarrer.')
    const room = liveKitRoomService()
    await room.createRoom({ name: session.id, maxParticipants: Math.min(session.maxParticipants, LIVEKIT_MEDIA_LIMIT), emptyTimeout: 300 })
    await session.update({ status: 'live', startedAt: new Date(), endedAt: null })
    return session.toJSON()
  }

  async endSession(actor: LiveActor, sessionId: string) {
    const session = await this.requireHost(actor, sessionId)
    if (session.status !== 'live') throw new BadRequestError('Seule une session en direct peut se terminer.')
    try { await liveKitRoomService().deleteRoom(session.id) } catch { /* Room may already have been closed by LiveKit. */ }
    await session.update({ status: 'ended', endedAt: new Date() })
    await LiveParticipant.update({ status: 'left', leftAt: new Date() }, { where: { liveSessionId: session.id, status: 'joined' } })
    await this.record(session.id, null, 'participant_left', 'session_ended')
    return session.toJSON()
  }

  async cancelSession(actor: LiveActor, sessionId: string) {
    const session = await this.requireHost(actor, sessionId)
    if (session.status !== 'scheduled') throw new BadRequestError('Seule une session planifiée peut être annulée.')
    await session.update({ status: 'cancelled', endedAt: new Date() })
    return session.toJSON()
  }

  async getWaitingRoom(actor: LiveActor, sessionId: string) {
    await this.requireHost(actor, sessionId)
    const participants = await LiveParticipant.findAll({ where: { liveSessionId: sessionId, status: 'waiting' }, order: [['createdAt', 'ASC']] })
    return participants.map((item) => ({ id: item.id, name: item.displayName, email: item.email, requested_at: item.createdAt }))
  }

  async decideAdmission(actor: LiveActor, sessionId: string, participantId: string, admitted: boolean) {
    await this.requireHost(actor, sessionId)
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: sessionId, status: 'waiting' } })
    if (!participant) throw new NotFoundError('Demande visiteur introuvable.')
    if (admitted) {
      if (participant.liveSessionId && (await LiveSession.findByPk(sessionId))?.status !== 'live') throw new BadRequestError('La salle doit être en direct pour admettre un visiteur.')
      await participant.update({ status: 'admitted' })
    } else {
      await participant.update({ status: 'rejected' })
    }
    return { id: participant.id, status: participant.status }
  }

  async listParticipants(actor: LiveActor, sessionId: string) {
    await this.requireHost(actor, sessionId)
    const room = await LiveParticipant.findAll({ where: { liveSessionId: sessionId, status: { [Op.in]: ['joined', 'left', 'removed'] } }, order: [['createdAt', 'ASC']] })
    let activeIdentities = new Set<string>()
    try {
      const live = await liveKitRoomService().listParticipants(sessionId)
      activeIdentities = new Set(live.map((participant) => participant.identity))
    } catch { /* Preserve persisted attendance when the SFU is unavailable. */ }
    let mediaByIdentity = new Map<string, { sid: string; source: string; muted: boolean }[]>()
    try {
      const live = await liveKitRoomService().listParticipants(sessionId)
      mediaByIdentity = new Map(live.map((participant) => [participant.identity, (participant.tracks ?? []).map((track) => ({ sid: track.sid, source: String(track.source), muted: track.muted }))]))
    } catch { /* Room state is eventually consistent with webhooks. */ }
    return room.map((item) => ({
      id: item.id, type: item.type, name: item.displayName, status: activeIdentities.has(item.identity) ? 'joined' : item.status,
      identity: item.identity, tracks: mediaByIdentity.get(item.identity) ?? [],
      screen_share_allowed: item.screenShareAllowed, joined_at: item.joinedAt, left_at: item.leftAt,
    }))
  }

  async getRoster(actor: LiveActor | null, visitor: LiveParticipant | null, sessionId: string, guestSlug?: string) {
    const session = await this.requireLiveSession(sessionId)
    if (visitor) {
      if (visitor.liveSessionId !== session.id || visitor.status !== 'joined') throw new ForbiddenError()
    } else if (!actor) {
      throw new ForbiddenError()
    } else if (actor.role === 'admin' || (actor.role === 'teacher' && session.teacherId === actor.userId)) {
      // Hosts and administrators can inspect the full roster.
    } else if (actor.role === 'learner') {
      const enrolled = await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } })
      const guestAllowed = session.guestLearnersEnabled && Boolean(guestSlug && guestSlug === session.guestSlug)
      if (!enrolled && !guestAllowed) throw new ForbiddenError()
    } else {
      throw new ForbiddenError()
    }
    const people = await LiveParticipant.findAll({ where: { liveSessionId: session.id, status: 'joined' }, order: [['createdAt', 'ASC']] })
    const active = await liveKitRoomService().listParticipants(session.id)
    const activeByIdentity = new Map(active.map((participant) => [participant.identity, participant]))
    return people.flatMap((person) => {
      const live = activeByIdentity.get(person.identity)
      if (!live) return []
      return [{
        id: person.id,
        identity: person.identity,
        name: person.displayName,
        type: person.type,
        tracks: (live.tracks ?? []).map((track) => ({ sid: track.sid, source: String(track.source), muted: track.muted })),
      }]
    })
  }

  async removeParticipant(actor: LiveActor, sessionId: string, participantId: string) {
    await this.requireHost(actor, sessionId)
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: sessionId } })
    if (!participant) throw new NotFoundError('Participant introuvable.')
    try { await liveKitRoomService().removeParticipant(sessionId, participant.identity) } catch { /* Participant may already be disconnected. */ }
    await participant.update({ status: 'removed', leftAt: new Date(), admissionTicketHash: null, apiTokenHash: null })
    await this.record(sessionId, participant.id, 'participant_left', 'removed')
    return { id: participant.id, status: 'removed' }
  }

  async requestScreenShare(actor: LiveActor | null, participant: LiveParticipant | null, sessionId?: string, guestSlug?: string) {
    const member = participant ?? (actor && sessionId ? await LiveParticipant.findOne({ where: { liveSessionId: sessionId, userId: actor.userId, status: 'joined' } }) : null)
    if (!member) throw new UnauthorizedError('Rejoignez la salle avant de demander un partage d’écran.')
    if (actor && !participant && member.liveSessionId !== sessionId) throw new ForbiddenError()
    if (member.userId && actor?.role === 'learner' && member.type === 'guest') {
      const session = await LiveSession.findByPk(member.liveSessionId)
      if (!session?.guestLearnersEnabled || guestSlug !== session.guestSlug) throw new ForbiddenError()
    }
    if (member.type === 'teacher' || member.type === 'admin') throw new BadRequestError('L’enseignant peut partager son écran sans demande.')
    const existing = await LiveScreenShareRequest.findOne({ where: { participantId: member.id, status: 'pending' } })
    if (existing) return { id: existing.id, status: existing.status }
    const request = await LiveScreenShareRequest.create({ liveSessionId: member.liveSessionId, participantId: member.id, status: 'pending', decidedAt: null })
    await this.record(member.liveSessionId, member.id, 'share_requested', null)
    return { id: request.id, status: request.status }
  }

  async listPresentationRequests(actor: LiveActor, sessionId: string) {
    await this.requireHost(actor, sessionId)
    const requests = await LiveScreenShareRequest.findAll({
      where: { liveSessionId: sessionId, status: 'pending' },
      include: [{ model: LiveParticipant, as: 'participant', attributes: ['id', 'displayName', 'type'] }],
      order: [['createdAt', 'ASC']],
    })
    return requests.map((request) => ({
      id: request.id, participant_id: request.participantId, status: request.status,
      name: (request as unknown as { participant?: { displayName: string } }).participant?.displayName ?? 'Participant',
      created_at: request.createdAt,
    }))
  }

  async decidePresentation(actor: LiveActor, requestId: string, approved: boolean) {
    const request = await LiveScreenShareRequest.findByPk(requestId)
    if (!request) throw new NotFoundError('Demande de partage introuvable.')
    await this.requireHost(actor, request.liveSessionId)
    if (request.status !== 'pending') throw new BadRequestError('Cette demande a déjà été traitée.')
    const participant = await LiveParticipant.findByPk(request.participantId)
    if (!participant) throw new NotFoundError('Participant introuvable.')
    await request.update({ status: approved ? 'approved' : 'rejected', decidedAt: new Date() })
    await participant.update({ screenShareAllowed: approved })
    const active = await liveKitRoomService().listParticipants(request.liveSessionId).catch(() => [])
    if (active.some((item) => item.identity === participant.identity)) {
      await liveKitRoomService().updateParticipant(request.liveSessionId, participant.identity, {
        permission: new ParticipantPermission({
          canPublish: true, canSubscribe: true, canPublishData: true,
          canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE, ...(approved ? [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : [])],
        }),
      })
    }
    await this.record(request.liveSessionId, participant.id, approved ? 'share_approved' : 'share_rejected', null)
    return { id: request.id, status: request.status, screen_share_allowed: approved }
  }

  async recordReaction(actor: LiveActor | null, visitor: LiveParticipant | null, value: string) {
    const participant = await this.resolveParticipant(actor, visitor)
    await this.record(participant.liveSessionId, participant.id, 'reaction', value)
    return { accepted: true }
  }

  async setHandRaise(actor: LiveActor | null, visitor: LiveParticipant | null, raised: boolean) {
    const participant = await this.resolveParticipant(actor, visitor)
    await this.record(participant.liveSessionId, participant.id, raised ? 'hand_raise' : 'hand_lower', null)
    return { raised }
  }

  async leave(actor: LiveActor | null, visitor: LiveParticipant | null, sessionId?: string) {
    const participant = visitor ?? (actor && sessionId ? await LiveParticipant.findOne({ where: { liveSessionId: sessionId, userId: actor.userId, status: 'joined' } }) : null)
    if (!participant) return { left: true }
    await participant.update({ status: 'left', leftAt: new Date(), apiTokenHash: null })
    await this.record(participant.liveSessionId, participant.id, 'participant_left', null)
    return { left: true }
  }

  async muteParticipantTrack(actor: LiveActor, sessionId: string, participantId: string, trackSid: string, muted: boolean) {
    await this.requireHost(actor, sessionId)
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: sessionId } })
    if (!participant) throw new NotFoundError('Participant introuvable.')
    await liveKitRoomService().mutePublishedTrack(sessionId, participant.identity, trackSid, muted)
    return { participant_id: participant.id, track_sid: trackSid, muted }
  }

  async engagement(actor: LiveActor, sessionId: string) {
    await this.requireHost(actor, sessionId)
    const events = await LiveEngagementEvent.findAll({ where: { liveSessionId: sessionId }, order: [['createdAt', 'DESC']], limit: 500 })
    const counts = new Map<string, number>()
    for (const event of events) if (event.eventType === 'reaction' && event.value) counts.set(event.value, (counts.get(event.value) ?? 0) + 1)
    return {
      participant_count: await LiveParticipant.count({ where: { liveSessionId: sessionId, status: 'joined' } }),
      reaction_counts: [...counts].map(([reaction, count]) => ({ reaction, count })),
      timeline: events.reverse().map((event) => ({ type: event.eventType, value: event.value, participant_id: event.participantId, at: event.createdAt })),
    }
  }

  async sessionSummary(actor: LiveActor, sessionId: string) {
    const session = await LiveSession.findByPk(sessionId, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
    })
    if (!session) throw new NotFoundError('Session introuvable.')
    const host = actor.role === 'admin' || (actor.role === 'teacher' && session.teacherId === actor.userId)
    if (!host) {
      const enrolled = actor.role === 'learner' && Boolean(await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } }))
      if (!enrolled || session.status !== 'ended') throw new ForbiddenError()
      const participant = await LiveParticipant.findOne({ where: { liveSessionId: session.id, userId: actor.userId, joinedAt: { [Op.not]: null } }, attributes: ['id'] })
      return { session_id: session.id, participated: Boolean(participant) }
    }

    const activityRows = await LiveActivity.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] })
    const activityIds = activityRows.map((activity) => activity.id)
    const responses = activityIds.length
      ? await LiveActivityResponse.findAll({ where: { activityId: { [Op.in]: activityIds } }, attributes: ['activityId', 'isCorrect'] })
      : []
    const responsesByActivity = new Map<string, { count: number; correct: number; graded: number }>()
    for (const response of responses) {
      const current = responsesByActivity.get(response.activityId) ?? { count: 0, correct: 0, graded: 0 }
      current.count += 1
      if (response.isCorrect !== null) {
        current.graded += 1
        if (response.isCorrect) current.correct += 1
      }
      responsesByActivity.set(response.activityId, current)
    }

    const [firstJoin, finalEvent] = await Promise.all([
      LiveEngagementEvent.findOne({ where: { liveSessionId: session.id, eventType: 'participant_joined' }, order: [['createdAt', 'ASC']] }),
      LiveEngagementEvent.findOne({ where: { liveSessionId: session.id, eventType: 'participant_left', value: 'session_ended' }, order: [['createdAt', 'DESC']] }),
    ])
    const startedAt = session.startedAt ?? firstJoin?.createdAt ?? null
    const endedAt = session.endedAt ?? (session.status === 'live' ? new Date() : finalEvent?.createdAt ?? null)
    const durationSeconds = startedAt && endedAt
      ? Math.max(0, Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000))
      : null
    const sessionData = session.toJSON() as unknown as { course?: { title?: string } }
    const course = sessionData.course
    const [participants, engagementEvents] = await Promise.all([
      LiveParticipant.findAll({
        where: { liveSessionId: session.id, joinedAt: { [Op.not]: null } },
        include: [{ model: User, as: 'user', attributes: ['id', 'name'], required: false }],
        order: [['joinedAt', 'ASC']],
      }),
      LiveEngagementEvent.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] }),
    ])
    const eventsByParticipant = new Map<string, typeof engagementEvents>()
    engagementEvents.forEach((event) => {
      if (!event.participantId) return
      const bucket = eventsByParticipant.get(event.participantId) ?? []
      bucket.push(event)
      eventsByParticipant.set(event.participantId, bucket)
    })
    const attendance = participants.map((participant) => {
      const participantEvents = eventsByParticipant.get(participant.id) ?? []
      const interactions = participantEvents
        .filter((event) => !['participant_joined', 'participant_left'].includes(event.eventType))
        .map((event) => ({ type: event.eventType, value: event.value, at: event.createdAt }))
      const visits: Array<{ joined_at: Date; left_at: Date | null }> = []
      participantEvents.forEach((event) => {
        if (event.eventType === 'participant_joined') {
          const previous = visits.at(-1)
          if (!previous || previous.left_at) visits.push({ joined_at: event.createdAt, left_at: null })
        } else if (event.eventType === 'participant_left' && event.value !== 'session_ended') {
          const current = visits.at(-1)
          if (current && !current.left_at) current.left_at = event.createdAt
        }
      })
      if (!visits.length && participant.joinedAt) visits.push({ joined_at: participant.joinedAt, left_at: participant.leftAt })
      else if (visits.length && !visits.at(-1)?.left_at && participant.leftAt) visits.at(-1)!.left_at = participant.leftAt
      const participantData = participant.toJSON() as typeof participant & { user?: { name?: string } | null }
      return { participant_id: participant.id, name: participantData.user?.name ?? participant.displayName, type: participant.type, visits, interactions }
    })

    return {
      session_id: session.id,
      title: session.title,
      course_title: course?.title ?? null,
      status: session.status,
      scheduled_at: session.scheduledAt,
      started_at: startedAt,
      ended_at: endedAt,
      duration_seconds: durationSeconds,
      participant_count: await LiveParticipant.count({ where: { liveSessionId: session.id, joinedAt: { [Op.not]: null } } }),
      activity_count: activityRows.length,
      activities: activityRows.map((activity) => {
        const stats = responsesByActivity.get(activity.id) ?? { count: 0, correct: 0, graded: 0 }
        return {
          id: activity.id,
          type: activity.type,
          question: activity.question,
          status: activity.status,
          response_count: stats.count,
          success_rate: stats.graded ? Math.round(stats.correct / stats.graded * 100) : null,
        }
      }),
      attendance,
    }
  }

  async handleWebhook(event: { event?: string; room?: { name?: string }; participant?: { identity?: string } }) {
    const sessionId = event.room?.name
    const identity = event.participant?.identity
    if (!sessionId) return
    if (event.event === 'participant_joined' && identity) {
      const participant = await LiveParticipant.findOne({ where: { liveSessionId: sessionId, identity } })
      if (participant) {
        await participant.update({ status: 'joined', joinedAt: participant.joinedAt ?? new Date(), leftAt: null })
        await this.record(sessionId, participant.id, 'participant_joined', null)
      }
    } else if (event.event === 'participant_left' && identity) {
      const participant = await LiveParticipant.findOne({ where: { liveSessionId: sessionId, identity } })
      if (participant && participant.status !== 'removed') {
        await participant.update({ status: 'left', leftAt: new Date(), apiTokenHash: null })
        await this.record(sessionId, participant.id, 'participant_left', null)
      }
    } else if (event.event === 'room_finished') {
      const session = await LiveSession.findByPk(sessionId)
      if (session?.status === 'live') await session.update({ status: 'ended', endedAt: new Date() })
    }
  }

  async findVisitorByApiToken(apiToken: string) {
    const participant = await LiveParticipant.findOne({
      where: { apiTokenHash: hash(apiToken), apiTokenExpiresAt: { [Op.gt]: new Date() }, status: 'joined', type: 'visitor' },
    })
    if (!participant) throw new UnauthorizedError('Le jeton participant est invalide ou expiré.')
    return participant
  }

  async validateGuestSlug(sessionId: string, guestSlug: string) {
    const session = await LiveSession.findByPk(sessionId)
    if (!session || !session.guestLearnersEnabled || session.guestSlug !== guestSlug) throw new ForbiddenError('Le lien apprenant invité est invalide.')
    return session
  }

  async getRoomActivities(participant: LiveParticipant) {
    return this.getActivitiesForVisitor(participant)
  }

  async getRoomAttendeesCount(sessionId: string) {
    return (await liveKitRoomService().listParticipants(sessionId)).length
  }

  private async assertRoomCapacity(session: LiveSession, identity: string) {
    const participants = await liveKitRoomService().listParticipants(session.id)
    if (participants.some((item) => item.identity === identity)) return
    if (participants.length >= Math.min(session.maxParticipants, LIVEKIT_MEDIA_LIMIT)) throw new ConflictError('La salle a atteint sa limite de participants.')
  }

  private async requireLiveSession(id: string) {
    const session = await LiveSession.findByPk(id)
    if (!session || session.status !== 'live') throw new BadRequestError('La salle n’est pas en direct.')
    return session
  }

  private async requireHost(actor: LiveActor, id: string) {
    const session = await LiveSession.findByPk(id)
    if (!session) throw new NotFoundError('Session introuvable.')
    if (actor.role !== 'admin' && !(actor.role === 'teacher' && session.teacherId === actor.userId)) throw new ForbiddenError()
    return session
  }

  private async resolveParticipant(actor: LiveActor | null, visitor: LiveParticipant | null) {
    if (visitor) return visitor
    if (!actor) throw new UnauthorizedError()
    const participant = await LiveParticipant.findOne({ where: { userId: actor.userId, status: 'joined' }, order: [['updatedAt', 'DESC']] })
    if (!participant) throw new BadRequestError('Rejoignez un live avant cette action.')
    return participant
  }

  private validateActivityAnswer(type: string, options: string[], answer: string | number[]) {
    if (type === 'open_question') {
      if (typeof answer !== 'string' || !answer.trim()) throw new BadRequestError('Saisissez une réponse texte.')
      return
    }
    if (!Array.isArray(answer) || answer.length < 1 || answer.some((item) => item < 0 || item >= options.length)) throw new BadRequestError('Sélectionnez un choix valide.')
    if (new Set(answer).size !== answer.length || (type !== 'multiple_choice' && answer.length !== 1)) throw new BadRequestError('Sélectionnez une réponse valide.')
  }

  private answersMatch(expected: number[], actual: number[]) {
    return expected.length === actual.length && expected.every((value) => actual.includes(value))
  }

  private record(sessionId: string, participantId: string | null, eventType: LiveEngagementEvent['eventType'], value: string | null) {
    return LiveEngagementEvent.create({ liveSessionId: sessionId, participantId, eventType, value })
  }
}
