import type { Request, Response } from 'express'
import { WebhookReceiver } from 'livekit-server-sdk'
import { getLiveKitConfiguration } from '../../config/env.js'
import { sendSuccess } from '../../shared/api-response.js'
import { NotFoundError, UnauthorizedError } from '../../shared/errors.js'
import { LiveSession } from './live.model.js'
import { LiveRoomService, type LiveActor } from './live-room.service.js'
import { LiveService } from './live.service.js'

const rooms = new LiveRoomService()
const activities = new LiveService()
const actor = (request: Request): LiveActor => ({ userId: request.auth!.userId, role: request.auth!.role, email: request.auth!.email })

export const LiveRoomController = {
  async publicSession(request: Request, response: Response) {
    const { slug } = request.validated!.params as { slug: string }
    return sendSuccess(response, await rooms.getPublicSession(slug))
  },
  async visitorJoin(request: Request, response: Response) {
    const { slug } = request.validated!.params as { slug: string }
    return sendSuccess(response, await rooms.joinVisitor(slug, request.validated!.body as { name: string; email: string }), 202)
  },
  async visitorWaitingStatus(request: Request, response: Response) {
    const { participantId } = request.validated!.params as { participantId: string }
    const { waiting_token: waitingToken } = request.validated!.body as { waiting_token: string }
    return sendSuccess(response, await rooms.visitorWaitingStatus(participantId, waitingToken))
  },
  async visitorToken(request: Request, response: Response) {
    const { ticket } = request.validated!.body as { ticket: string }
    return sendSuccess(response, await rooms.exchangeVisitorTicket(ticket))
  },
  async issueParticipantToken(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    const { guest_slug: guestSlug } = request.validated!.body as { guest_slug?: string }
    return sendSuccess(response, await rooms.issueParticipantToken(actor(request), sessionId, guestSlug))
  },
  async listWaitingRoom(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.getWaitingRoom(actor(request), sessionId))
  },
  async decideAdmission(request: Request, response: Response) {
    const { sessionId, participantId } = request.validated!.params as { sessionId: string; participantId: string }
    const { admitted } = request.validated!.body as { admitted: boolean }
    return sendSuccess(response, await rooms.decideAdmission(actor(request), sessionId, participantId, admitted))
  },
  async denyAdmission(request: Request, response: Response) {
    const { sessionId, participantId } = request.validated!.params as { sessionId: string; participantId: string }
    return sendSuccess(response, await rooms.decideAdmission(actor(request), sessionId, participantId, false))
  },
  async listParticipants(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.listParticipants(actor(request), sessionId))
  },
  async roster(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    const { guest_slug: guestSlug } = request.validated!.query as { guest_slug?: string }
    return sendSuccess(response, await rooms.getRoster(request.auth ? actor(request) : null, request.liveParticipant ?? null, sessionId, guestSlug))
  },
  async removeParticipant(request: Request, response: Response) {
    const { sessionId, participantId } = request.validated!.params as { sessionId: string; participantId: string }
    return sendSuccess(response, await rooms.removeParticipant(actor(request), sessionId, participantId))
  },
  async requestPresentation(request: Request, response: Response) {
    const { session_id: sessionId, guest_slug: guestSlug } = request.validated!.body as { session_id?: string; guest_slug?: string }
    return sendSuccess(response, await rooms.requestScreenShare(request.auth ? actor(request) : null, request.liveParticipant ?? null, sessionId, guestSlug), 201)
  },
  async listPresentationRequests(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.listPresentationRequests(actor(request), sessionId))
  },
  async decidePresentation(request: Request, response: Response) {
    const { requestId } = request.validated!.params as { requestId: string }
    const { approved } = request.validated!.body as { approved: boolean }
    return sendSuccess(response, await rooms.decidePresentation(actor(request), requestId, approved))
  },
  async react(request: Request, response: Response) {
    const { value } = request.validated!.body as { value: string }
    return sendSuccess(response, await rooms.recordReaction(request.auth ? actor(request) : null, request.liveParticipant ?? null, value), 201)
  },
  async handRaise(request: Request, response: Response) {
    const { raised } = request.validated!.body as { raised: boolean }
    return sendSuccess(response, await rooms.setHandRaise(request.auth ? actor(request) : null, request.liveParticipant ?? null, raised))
  },
  async leave(request: Request, response: Response) {
    const { session_id: sessionId } = request.validated!.body as { session_id?: string }
    return sendSuccess(response, await rooms.leave(request.auth ? actor(request) : null, request.liveParticipant ?? null, sessionId))
  },
  async muteParticipantTrack(request: Request, response: Response) {
    const { sessionId, participantId } = request.validated!.params as { sessionId: string; participantId: string }
    const { track_sid: trackSid, muted } = request.validated!.body as { track_sid: string; muted: boolean }
    return sendSuccess(response, await rooms.muteParticipantTrack(actor(request), sessionId, participantId, trackSid, muted))
  },
  async engagement(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.engagement(actor(request), sessionId))
  },
  async sessionSummary(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.sessionSummary(actor(request), sessionId))
  },
  async listVisitorActivities(request: Request, response: Response) {
    if (!request.liveParticipant) throw new UnauthorizedError()
    return sendSuccess(response, await rooms.getRoomActivities(request.liveParticipant))
  },
  async submitVisitorActivityResponse(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    const { answer } = request.validated!.body as { answer: string | number[] }
    if (!request.liveParticipant) throw new UnauthorizedError()
    return sendSuccess(response, await rooms.submitVisitorActivityResponse(request.liveParticipant, activityId, answer), 201)
  },
  async startSession(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.startSession(actor(request), sessionId))
  },
  async endSession(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.endSession(actor(request), sessionId))
  },
  async cancelSession(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await rooms.cancelSession(actor(request), sessionId))
  },
  async createSession(request: Request, response: Response) {
    return sendSuccess(response, await activities.createSession(actor(request), request.validated!.body as never), 201)
  },
  async listSessions(request: Request, response: Response) {
    return sendSuccess(response, await activities.listSessions(actor(request)))
  },
  async handleWebhook(request: Request, response: Response) {
    if (!Buffer.isBuffer(request.body)) throw new UnauthorizedError('Le corps webhook doit être brut.')
    const { apiKey, apiSecret } = getLiveKitConfiguration()
    const receiver = new WebhookReceiver(apiKey, apiSecret)
    const event = await receiver.receive(request.body.toString('utf8'), request.header('Authorization'))
    await rooms.handleWebhook(event)
    return response.status(200).json({ received: true })
  },
  async listActivitiesForSession(request: Request, response: Response) {
    const { liveSessionId } = request.validated!.params as { liveSessionId: string }
    const { guest_slug: guestSlug } = request.validated!.query as { guest_slug?: string }
    if (request.auth) return sendSuccess(response, await activities.listActivities(actor(request), liveSessionId, guestSlug))
    const session = await LiveSession.findByPk(liveSessionId)
    if (!session || session.id !== request.liveParticipant?.liveSessionId) throw new NotFoundError('Session introuvable.')
    return sendSuccess(response, await rooms.getRoomActivities(request.liveParticipant!))
  },
  async submitResponse(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    const { answer, guest_slug: guestSlug } = request.validated!.body as { answer: string | number[]; guest_slug?: string }
    if (request.liveParticipant) return sendSuccess(response, await rooms.submitVisitorActivityResponse(request.liveParticipant, activityId, answer), 201)
    return sendSuccess(response, await activities.submitResponse(actor(request), activityId, answer, guestSlug), 201)
  },
  async pollResults(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    if (request.liveParticipant) return sendSuccess(response, await rooms.pollResultsForVisitor(request.liveParticipant, activityId))
    const { guest_slug: guestSlug } = (request.validated?.query ?? {}) as { guest_slug?: string }
    if (request.auth) return sendSuccess(response, await activities.pollResults(actor(request), activityId, guestSlug))
    throw new UnauthorizedError()
  },
}
