import { logger } from '../config/logger.js'
import {
  AuthAuditRepository,
  type AuditEventInput,
  type IAuthAuditRepository,
} from '../modules/auth/auth-audit.repository.js'

export interface IAuditEventRecorder {
  record(data: AuditEventInput): Promise<void>
}

export class AuditEventRecorder implements IAuditEventRecorder {
  constructor(
    private readonly audit: Pick<IAuthAuditRepository, 'create'> = new AuthAuditRepository(),
  ) {}

  async record(data: AuditEventInput): Promise<void> {
    try {
      await this.audit.create(data)
    } catch (error) {
      logger.warn(
        { error, eventType: data.eventType, userId: data.userId },
        'Impossible d’écrire l’événement d’audit.',
      )
    }
  }
}
