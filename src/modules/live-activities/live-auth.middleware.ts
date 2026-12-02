import type { RequestHandler } from 'express'
import { LiveRoomService } from './live-room.service.js'
import { UnauthorizedError } from '../../shared/errors.js'
import { ForbiddenError } from '../../shared/errors.js'

const roomService = new LiveRoomService()

export const requireLiveActor: RequestHandler = (request, _response, next) => {
  if (request.auth && !request.auth.emailVerifiedAt) return next(new ForbiddenError('Vérifiez votre adresse email avant de continuer.', 'EMAIL_NOT_VERIFIED'))
  if (request.auth || request.liveParticipant) return next()
  next(new UnauthorizedError())
}

export const optionalVisitorParticipant: RequestHandler = (request, _response, next) => {
  const apiToken = request.header('x-live-participant-token')
  if (!apiToken) return next()
  void roomService.findVisitorByApiToken(apiToken)
    .then((participant) => {
      request.liveParticipant = participant
      next()
    })
    .catch(next)
}
