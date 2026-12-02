import { Router } from 'express'
import { authenticate, authorize, optionalAuthenticate, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { LiveController } from './live.controller.js'
import { LiveRoomController } from './live-room.controller.js'
import { optionalVisitorParticipant, requireLiveActor } from './live-auth.middleware.js'
import {
  activityIdParamsSchema,
  createActivitySchema,
  liveSessionIdParamsSchema,
  sessionIdParamsSchema,
  createLiveSessionSchema,
  submitActivityResponseSchema,
  publicSlugParamsSchema,
  visitorJoinSchema,
  visitorTokenSchema,
  visitorWaitingSchema,
  visitorPollParamsSchema,
  participantActionParamsSchema,
  decidePresentationSchema,
  decideAdmissionSchema,
  presentationParamsSchema,
  guestAccessQuerySchema,
  sessionIdQuerySchema,
  reactionSchema,
  handRaiseSchema,
  muteTrackSchema,
} from './activity.schema.js'

export const liveRouter = Router()

const signedIn = [authenticate, requireVerifiedEmail] as const
const optionalParticipant = [optionalAuthenticate, optionalVisitorParticipant, requireLiveActor] as const

// Visitor lobby and one-time ticket exchange do not require an LMS account.
liveRouter.get('/lives/public/:slug', validateParams(publicSlugParamsSchema), asyncHandler(LiveRoomController.publicSession))
liveRouter.post('/lives/public/:slug/join', validateParams(publicSlugParamsSchema), validateBody(visitorJoinSchema), asyncHandler(LiveRoomController.visitorJoin))
liveRouter.post('/lives/public/waiting/:participantId', validateParams(visitorPollParamsSchema), validateBody(visitorWaitingSchema), asyncHandler(LiveRoomController.visitorWaitingStatus))
liveRouter.post('/lives/participant/token', validateBody(visitorTokenSchema), asyncHandler(LiveRoomController.visitorToken))

// Session planning, membership access, and room moderation.
liveRouter.get('/live-sessions', ...signedIn, asyncHandler(LiveRoomController.listSessions))
liveRouter.get('/lives', ...signedIn, asyncHandler(LiveRoomController.listSessions))
liveRouter.post('/live-sessions', ...signedIn, authorize('teacher', 'admin'), validateBody(createLiveSessionSchema), asyncHandler(LiveRoomController.createSession))
liveRouter.post('/lives', ...signedIn, authorize('teacher', 'admin'), validateBody(createLiveSessionSchema), asyncHandler(LiveRoomController.createSession))
liveRouter.post('/live-sessions/:sessionId/start', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.startSession))
liveRouter.post('/lives/:sessionId/start', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.startSession))
liveRouter.post('/live-sessions/:sessionId/end', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.endSession))
liveRouter.post('/lives/:sessionId/end', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.endSession))
liveRouter.post('/lives/:sessionId/cancel', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.cancelSession))
liveRouter.post('/live-sessions/:sessionId/token', ...signedIn, validateParams(sessionIdParamsSchema), validateBody(guestAccessQuerySchema), asyncHandler(LiveRoomController.issueParticipantToken))
liveRouter.post('/lives/:sessionId/participants/:participantId/admit', ...signedIn, authorize('teacher', 'admin'), validateParams(participantActionParamsSchema), validateBody(decideAdmissionSchema), asyncHandler(LiveRoomController.decideAdmission))
liveRouter.post('/lives/:sessionId/participants/:participantId/deny', ...signedIn, authorize('teacher', 'admin'), validateParams(participantActionParamsSchema), asyncHandler(LiveRoomController.denyAdmission))
liveRouter.get('/lives/:sessionId/waiting-room', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.listWaitingRoom))
liveRouter.get('/lives/:sessionId/participants', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.listParticipants))
liveRouter.get('/lives/:sessionId/roster', ...optionalParticipant, validateParams(sessionIdParamsSchema), validateQuery(guestAccessQuerySchema), asyncHandler(LiveRoomController.roster))
liveRouter.post('/lives/:sessionId/participants/:participantId/remove', ...signedIn, authorize('teacher', 'admin'), validateParams(participantActionParamsSchema), asyncHandler(LiveRoomController.removeParticipant))
liveRouter.post('/lives/:sessionId/participants/:participantId/mute', ...signedIn, authorize('teacher', 'admin'), validateParams(participantActionParamsSchema), validateBody(muteTrackSchema), asyncHandler(LiveRoomController.muteParticipantTrack))
liveRouter.get('/lives/:sessionId/presentation-requests', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.listPresentationRequests))
liveRouter.post('/lives/presentation-requests/:requestId/decision', ...signedIn, authorize('teacher', 'admin'), validateParams(presentationParamsSchema), validateBody(decidePresentationSchema), asyncHandler(LiveRoomController.decidePresentation))
liveRouter.get('/lives/:sessionId/engagement', ...signedIn, authorize('teacher', 'admin'), validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.engagement))
liveRouter.get('/lives/:sessionId/summary', ...signedIn, validateParams(sessionIdParamsSchema), asyncHandler(LiveRoomController.sessionSummary))

// Activity APIs support authenticated learners and admitted visitors.
liveRouter.get('/live-sessions/:liveSessionId/activities', ...optionalParticipant, validateParams(liveSessionIdParamsSchema), validateQuery(guestAccessQuerySchema), asyncHandler(LiveRoomController.listActivitiesForSession))
liveRouter.post('/live-sessions/:liveSessionId/activities', ...signedIn, authorize('teacher', 'admin'), validateParams(liveSessionIdParamsSchema), validateBody(createActivitySchema), asyncHandler(LiveController.createActivity))
liveRouter.post('/activities/:activityId/responses', ...optionalParticipant, validateParams(activityIdParamsSchema), validateBody(submitActivityResponseSchema), asyncHandler(LiveRoomController.submitResponse))
liveRouter.post('/activities/:activityId/open', ...signedIn, authorize('teacher', 'admin'), validateParams(activityIdParamsSchema), asyncHandler(LiveController.openActivity))
liveRouter.post('/activities/:activityId/close', ...signedIn, authorize('teacher', 'admin'), validateParams(activityIdParamsSchema), asyncHandler(LiveController.closeActivity))
liveRouter.post('/activities/:activityId/reveal', ...signedIn, authorize('teacher', 'admin'), validateParams(activityIdParamsSchema), asyncHandler(LiveController.revealActivity))
liveRouter.get('/activities/:activityId/analytics', ...signedIn, authorize('teacher', 'admin'), validateParams(activityIdParamsSchema), asyncHandler(LiveController.analytics))
liveRouter.get('/activities/:activityId/results', ...optionalParticipant, validateParams(activityIdParamsSchema), validateQuery(guestAccessQuerySchema), asyncHandler(LiveRoomController.pollResults))

// Visitor-only participant API uses its short-lived, scoped header token.
liveRouter.get('/lives/participant/activities', optionalVisitorParticipant, requireLiveActor, asyncHandler(LiveRoomController.listVisitorActivities))
liveRouter.post('/lives/participant/activities/:activityId/responses', optionalVisitorParticipant, requireLiveActor, validateParams(activityIdParamsSchema), validateBody(submitActivityResponseSchema), asyncHandler(LiveRoomController.submitVisitorActivityResponse))
liveRouter.post('/lives/participant/presentation-requests', ...optionalParticipant, validateBody(sessionIdQuerySchema), asyncHandler(LiveRoomController.requestPresentation))
liveRouter.post('/lives/participant/reactions', ...optionalParticipant, validateBody(reactionSchema), asyncHandler(LiveRoomController.react))
liveRouter.post('/lives/participant/hand-raise', ...optionalParticipant, validateBody(handRaiseSchema), asyncHandler(LiveRoomController.handRaise))
liveRouter.post('/lives/participant/leave', ...optionalParticipant, validateBody(sessionIdQuerySchema), asyncHandler(LiveRoomController.leave))
