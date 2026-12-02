import type { UserRole } from '../modules/users/user.model.js'
import type { LiveParticipant } from '../modules/live-activities/live.model.js'

declare global {
  namespace Express {
    interface Request {
      requestId: string
      validated?: {
        body?: unknown
        params?: unknown
        query?: unknown
      }
      auth?: {
        userId: string
        email: string
        role: UserRole
        sessionId: string
        emailVerifiedAt: Date | null
      }
      liveParticipant?: LiveParticipant
    }
  }
}

export {}
