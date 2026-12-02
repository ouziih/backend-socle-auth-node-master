import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { LiveService } from './live.service.js'

const service = new LiveService()
const actor = (request: Request) => ({ userId: request.auth!.userId, role: request.auth!.role })

export const LiveController = {
  async listSessions(request: Request, response: Response) {
    return sendSuccess(response, await service.listSessions(actor(request)))
  },
  async createSession(request: Request, response: Response) {
    return sendSuccess(response, await service.createSession(actor(request), request.validated!.body as never), 201)
  },
  async startSession(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await service.changeSessionStatus(actor(request), sessionId, 'live'))
  },
  async endSession(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as { sessionId: string }
    return sendSuccess(response, await service.changeSessionStatus(actor(request), sessionId, 'ended'))
  },
  async listActivities(request: Request, response: Response) {
    const { liveSessionId } = request.validated!.params as { liveSessionId: string }
    return sendSuccess(response, await service.listActivities(actor(request), liveSessionId))
  },
  async createActivity(request: Request, response: Response) {
    const { liveSessionId } = request.validated!.params as { liveSessionId: string }
    return sendSuccess(response, await service.createActivity(actor(request), liveSessionId, request.validated!.body as never), 201)
  },
  async submitResponse(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    const { answer } = request.validated!.body as { answer: string | number[] }
    return sendSuccess(response, await service.submitResponse(actor(request), activityId, answer), 201)
  },
  async openActivity(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    return sendSuccess(response, await service.openActivity(actor(request), activityId))
  },
  async closeActivity(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    return sendSuccess(response, await service.closeActivity(actor(request), activityId))
  },
  async revealActivity(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    return sendSuccess(response, await service.revealActivity(actor(request), activityId))
  },
  async analytics(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    return sendSuccess(response, await service.analytics(actor(request), activityId))
  },
  async pollResults(request: Request, response: Response) {
    const { activityId } = request.validated!.params as { activityId: string }
    return sendSuccess(response, await service.pollResults(actor(request), activityId))
  },
}
