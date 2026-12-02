import { Op, type WhereOptions } from 'sequelize'
import { buildDateRangeCondition, likePattern } from '../../utils/utils.js'
import { AuthAuditEvent } from './auth-audit-event.model.js'

export interface AuditEventInput {
  userId?: string | null
  eventType: string
  status?: 'success' | 'failure'
  emailHash?: string | null
  ipAddress?: string | null
  userAgent?: string | null
  metadata?: Record<string, unknown> | null
}

export interface ListAuditEventsFilters {
  page: number
  perPage: number
  search?: string
  status?: 'success' | 'failure'
  eventType?: string
  from?: Date
  to?: Date
}

export interface ListAuditEventsInput extends ListAuditEventsFilters {
  userId: string
}

export interface ListAllAuditEventsInput extends ListAuditEventsFilters {
  userId?: string
}

export interface IAuthAuditRepository {
  create(data: AuditEventInput): Promise<void>
  listForUser(input: ListAuditEventsInput): Promise<{ rows: AuthAuditEvent[]; count: number }>
  listAll(input: ListAllAuditEventsInput): Promise<{ rows: AuthAuditEvent[]; count: number }>
}

export class AuthAuditRepository implements IAuthAuditRepository {
  async create(data: AuditEventInput): Promise<void> {
    await AuthAuditEvent.create(data)
  }

  listForUser(input: ListAuditEventsInput) {
    return this.list(input)
  }

  listAll(input: ListAllAuditEventsInput) {
    return this.list(input)
  }

  private list(input: ListAllAuditEventsInput) {
    const createdAt = buildDateRangeCondition(input.from, input.to)
    const where: WhereOptions = {
      ...(input.userId ? { userId: input.userId } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.eventType ? { eventType: input.eventType } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(input.search
        ? {
            [Op.or]: [
              { eventType: { [Op.like]: likePattern(input.search) } },
              { ipAddress: { [Op.like]: likePattern(input.search) } },
              { userAgent: { [Op.like]: likePattern(input.search) } },
            ],
          }
        : {}),
    }

    return AuthAuditEvent.findAndCountAll({
      where,
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
    })
  }
}
