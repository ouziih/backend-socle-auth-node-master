import {
  AuthAuditRepository,
  type IAuthAuditRepository,
  type ListAllAuditEventsInput,
} from '../auth/auth-audit.repository.js'
import { buildPaginationMeta } from '../../utils/utils.js'

export class ActivityService {
  constructor(
    private readonly audit: IAuthAuditRepository = new AuthAuditRepository(),
  ) {}

  async list(input: ListAllAuditEventsInput) {
    const result = await this.audit.listAll(input)
    return {
      events: result.rows.map((event) => ({
        id: event.id,
        user_id: event.userId,
        type: event.eventType,
        status: event.status,
        ip_address: event.ipAddress,
        user_agent: event.userAgent,
        metadata: event.metadata,
        created_at: event.createdAt,
      })),
      pagination: buildPaginationMeta(input.page, input.perPage, result.count),
    }
  }
}
