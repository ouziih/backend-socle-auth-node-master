import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { ActivityService } from './activity.service.js'

const service = new ActivityService()

export const ActivityController = {
  async index(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      per_page: number
      user_id?: string
      event_type?: string
      status?: 'success' | 'failure'
      search?: string
      from?: Date
      to?: Date
    }
    const result = await service.list({
      page: query.page,
      perPage: query.per_page,
      ...(query.user_id ? { userId: query.user_id } : {}),
      ...(query.event_type ? { eventType: query.event_type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search ? { search: query.search } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
    })
    return sendSuccess(response, result.events, 200, result.pagination)
  },
}
