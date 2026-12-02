import type { Request, Response } from 'express'
import { sendSuccess } from '../../../shared/api-response.js'
import { ModuleService } from '../module/module.service.js'
import { isAdmin } from '../../../utils/utils.js';
import type { CourseModule } from './module.model.js'

const service = new ModuleService()

export const ModuleController = {
  async create(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as {
      title: string
      order?: number
    }
    return sendSuccess(
      response,
      await service.create(
        request.auth!.userId,
        isAdmin(request),
        id,
        input,
      ),
      201,
    )
  },

  async update(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as { moduleId: string }
    const input = request.validated?.body as Partial<Pick<CourseModule, 'title' | 'order'>>
    return sendSuccess(
      response,
      await service.update(
        request.auth!.userId,
        isAdmin(request),
        moduleId,
        input,
      ),
    )
  },

  async remove(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as { moduleId: string }
    return sendSuccess(
      response,
      await service.remove(request.auth!.userId, isAdmin(request), moduleId),
    )
  },
}
