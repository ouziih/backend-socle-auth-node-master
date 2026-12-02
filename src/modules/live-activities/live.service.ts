import { Op } from 'sequelize'
import { generateOpaqueToken } from '../../shared/token.js'
import { env } from '../../config/env.js'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { BadRequestError, ForbiddenError, NotFoundError } from '../../shared/errors.js'
import { LiveActivity, LiveActivityResponse, LiveSession, type LiveActivityType } from './live.model.js'

type Actor = { userId: string; role: 'admin' | 'teacher' | 'learner' }
type ActivityInput = { type: LiveActivityType; question: string; options: string[]; correct_answers: number[] }

export class LiveService {
  async createSession(actor: Actor, input: { course_id: string; title: string; scheduled_at?: string | null; guest_learners_enabled?: boolean; max_participants?: number }) {
    if (actor.role !== 'teacher' && actor.role !== 'admin') throw new ForbiddenError()
    const course = await Course.findByPk(input.course_id)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (actor.role === 'teacher' && course.teacherId !== actor.userId) throw new ForbiddenError('Ce cours ne vous appartient pas.')
    const session = await LiveSession.create({
      courseId: course.id,
      teacherId: course.teacherId,
      title: input.title,
      scheduledAt: input.scheduled_at ? new Date(input.scheduled_at) : null,
      status: 'scheduled',
      publicSlug: generateOpaqueToken().slice(0, 48),
      guestSlug: generateOpaqueToken().slice(0, 48),
      guestLearnersEnabled: input.guest_learners_enabled ?? true,
      maxParticipants: Math.min(input.max_participants ?? 200, 200),
    })
    return this.sessionJSON(session, true)
  }

  async listSessions(actor: Actor) {
    const where = actor.role === 'admin' ? {} : actor.role === 'teacher'
      ? { teacherId: actor.userId }
      : { status: { [Op.in]: ['scheduled', 'live', 'ended'] } }
    const rows = await LiveSession.findAll({
      where,
      include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['scheduledAt', 'ASC'], ['createdAt', 'DESC']],
    })
    if (actor.role !== 'learner') return rows.map((row) => this.sessionJSON(row, true))
    const allowed = await Promise.all(rows.map(async (row) => {
      const enrollment = await Enrollment.findOne({ where: { userId: actor.userId, courseId: row.courseId } })
      return enrollment ? this.sessionJSON(row, false) : null
    }))
    return allowed.filter(Boolean)
  }

  async changeSessionStatus(actor: Actor, sessionId: string, status: 'live' | 'ended') {
    const session = await this.requireHost(actor, sessionId)
    if (status === 'live' && session.status !== 'scheduled') throw new BadRequestError('Seule une session planifiée peut démarrer.')
    if (status === 'ended' && session.status !== 'live') throw new BadRequestError('Seule une session en direct peut se terminer.')
    await session.update({ status })
    return session.toJSON()
  }

  async createActivity(actor: Actor, sessionId: string, input: ActivityInput) {
    const session = await this.requireHost(actor, sessionId)
    if (session.status === 'ended' || session.status === 'cancelled') throw new BadRequestError('Une session terminée ne peut plus recevoir d’activité.')
    const activity = await LiveActivity.create({
      liveSessionId: sessionId,
      type: input.type,
      question: input.question,
      options: input.options,
      correctAnswers: input.correct_answers,
      status: 'pending',
      revealedAt: null,
    })
    return this.publicActivity(activity, false)
  }

  async listActivities(actor: Actor, sessionId: string, guestSlug?: string) {
    const session = await LiveSession.findByPk(sessionId)
    if (!session) throw new NotFoundError('Session introuvable.')
    const host = actor.role === 'admin' || (actor.role === 'teacher' && session.teacherId === actor.userId)
    const guestAllowed = actor.role === 'learner' && session.guestLearnersEnabled && Boolean(guestSlug && session.guestSlug === guestSlug)
    if (!host) {
      if (actor.role !== 'learner' || (!guestAllowed && !await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } }))) {
        throw new ForbiddenError()
      }
    }
    const activities = await LiveActivity.findAll({ where: { liveSessionId: sessionId }, order: [['createdAt', 'ASC']] })
    return Promise.all(activities.map(async (activity) => {
      const data = this.publicActivity(activity, host) as Record<string, unknown>
      if (!host) {
        const response = await LiveActivityResponse.findOne({ where: { activityId: activity.id, userId: actor.userId } })
        if (response) {
          data.my_response = response.answer
          data.my_score = activity.revealedAt && response.isCorrect !== null ? (response.isCorrect ? 1 : 0) : null
        }
      }
      return data
    }))
  }

  async submitResponse(actor: Actor, activityId: string, answer: string | number[], guestSlug?: string) {
    if (actor.role !== 'learner') throw new ForbiddenError('Seul un apprenant peut répondre à cette activité.')
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity) throw new NotFoundError('Activité introuvable.')
    const session = await LiveSession.findByPk(activity.liveSessionId)
    if (!session || session.status !== 'live') throw new BadRequestError('Cette session n’accepte pas de réponse.')
    if (activity.status !== 'open') throw new BadRequestError('Cette activité n’accepte pas de réponse.')
    const guestAllowed = session.guestLearnersEnabled && Boolean(guestSlug && guestSlug === session.guestSlug)
    if (!guestAllowed && !await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } })) throw new ForbiddenError('Vous devez être inscrit au cours ou utiliser le lien apprenant invité.')
    this.validateAnswer(activity.type, activity.options, answer)
    const isCorrect = ['single_choice', 'multiple_choice', 'true_false'].includes(activity.type)
      ? this.isCorrect(activity.correctAnswers, answer as number[])
      : null
    const [record] = await LiveActivityResponse.findOrCreate({
      where: { activityId, userId: actor.userId },
      defaults: { activityId, userId: actor.userId, answer, isCorrect },
    })
    if (record.answer !== answer || record.isCorrect !== isCorrect) await record.update({ answer, isCorrect })
    return { activity_id: activityId, submitted: true, score: activity.revealedAt ? (isCorrect ? 1 : 0) : null }
  }

  async closeActivity(actor: Actor, activityId: string) {
    const activity = await this.requireActivityHost(actor, activityId)
    await activity.update({ status: 'closed' })
    return this.publicActivity(activity, true)
  }

  async openActivity(actor: Actor, activityId: string) {
    const activity = await this.requireActivityHost(actor, activityId)
    const session = await LiveSession.findByPk(activity.liveSessionId)
    if (session?.status !== 'live') throw new BadRequestError('La session doit être en direct pour ouvrir une activité.')
    if (activity.status !== 'pending') throw new BadRequestError('Seule une activité en attente peut être ouverte.')
    await activity.update({ status: 'open' })
    return this.publicActivity(activity, true)
  }

  async revealActivity(actor: Actor, activityId: string) {
    const activity = await this.requireActivityHost(actor, activityId)
    if (activity.status !== 'closed') throw new BadRequestError('Fermez l’activité avant de révéler la correction.')
    if (!activity.revealedAt) await activity.update({ revealedAt: new Date() })
    return this.publicActivity(activity, true)
  }

  async analytics(actor: Actor, activityId: string) {
    const activity = await this.requireActivityHost(actor, activityId)
    const responses = await LiveActivityResponse.findAll({ where: { activityId } })
    const counts = new Map<string, number>()
    for (const response of responses) {
      const selected = Array.isArray(response.answer) ? response.answer : [response.answer]
      for (const entry of selected) {
        const label = typeof entry === 'number' ? activity.options[entry] ?? 'Réponse invalide' : entry
        counts.set(label, (counts.get(label) ?? 0) + 1)
      }
    }
    const graded = responses.filter((response) => response.isCorrect !== null)
    return {
      response_count: responses.length,
      distribution: [...counts].map(([option, count]) => ({ option, count })),
      success_rate: graded.length ? Math.round(graded.filter((response) => response.isCorrect).length / graded.length * 100) : null,
      ...(activity.type === 'open_question'
        ? { open_responses: responses.map((response) => ({ user_id: response.userId, participant_id: response.participantId, answer: response.answer })) }
        : {}),
    }
  }

  async pollResults(actor: Actor, activityId: string, guestSlug?: string) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity || activity.type !== 'poll') throw new NotFoundError('Sondage introuvable.')
    const session = await LiveSession.findByPk(activity.liveSessionId)
    if (!session) throw new NotFoundError('Session introuvable.')
    const host = actor.role === 'admin' || (actor.role === 'teacher' && session.teacherId === actor.userId)
    const guestAllowed = actor.role === 'learner' && session.guestLearnersEnabled && Boolean(guestSlug && guestSlug === session.guestSlug)
    if (!host && actor.role !== 'learner') throw new ForbiddenError()
    if (!host && !guestAllowed && !await Enrollment.findOne({ where: { userId: actor.userId, courseId: session.courseId } })) throw new ForbiddenError()
    const responses = await LiveActivityResponse.findAll({ where: { activityId } })
    const counts = new Map<string, number>()
    for (const response of responses) {
      const index = Array.isArray(response.answer) ? response.answer[0] : undefined
      const label = typeof index === 'number' ? activity.options[index] ?? 'Réponse invalide' : 'Réponse invalide'
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return { response_count: responses.length, distribution: activity.options.map((option) => ({ option, count: counts.get(option) ?? 0 })) }
  }

  private validateAnswer(type: string, options: string[], answer: string | number[]) {
    if (type === 'open_question') {
      if (typeof answer !== 'string' || !answer.trim()) throw new BadRequestError('Saisissez une réponse texte.')
      return
    }
    if (!Array.isArray(answer) || answer.length < 1 || answer.some((item) => item < 0 || item >= options.length)) throw new BadRequestError('Sélectionnez un choix valide.')
    if (new Set(answer).size !== answer.length) throw new BadRequestError('Un même choix ne peut pas être sélectionné deux fois.')
    if (type !== 'multiple_choice' && answer.length !== 1) throw new BadRequestError('Sélectionnez une seule réponse.')
  }

  private isCorrect(expected: number[], actual: number[]) {
    return expected.length === actual.length && expected.every((value) => actual.includes(value))
  }

  private publicActivity(activity: LiveActivity, isHost: boolean) {
    const data = activity.toJSON() as Record<string, unknown>
    if (!isHost && !activity.revealedAt) delete data.correctAnswers
    return data
  }

  private sessionJSON(session: LiveSession, owner: boolean) {
    const data = session.toJSON() as Record<string, unknown>
    const course = data.course as { title?: string } | undefined
    data.course_title = course?.title ?? null
    delete data.guestSlug
    delete data.publicSlug
    if (owner) {
      data.links = {
        members: `${env.FRONTEND_URL}/learner/visio/${session.id}`,
        learner_guests: `${env.FRONTEND_URL}/learner/visio/${session.id}?guest=${session.guestSlug}`,
        visitors: `${env.FRONTEND_URL}/lives/visitor/${session.publicSlug}`,
      }
    }
    return data
  }

  private async requireActivityHost(actor: Actor, activityId: string) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity) throw new NotFoundError('Activité introuvable.')
    await this.requireHost(actor, activity.liveSessionId)
    return activity
  }

  private async requireHost(actor: Actor, sessionId: string) {
    const session = await LiveSession.findByPk(sessionId)
    if (!session) throw new NotFoundError('Session introuvable.')
    if (actor.role !== 'admin' && !(actor.role === 'teacher' && session.teacherId === actor.userId)) throw new ForbiddenError()
    return session
  }
}
