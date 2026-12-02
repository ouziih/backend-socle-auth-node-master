import type { Request, Response } from 'express'
import { sendSuccess } from '../../../shared/api-response.js'
import { isAdmin } from '../../../utils/utils.js'
import { LessonService } from './lesson.service.js'
import type { Lesson } from './lesson.model.js'
import type { UpdateLessonVideoRecord } from './lesson-video.repository.js'

const service = new LessonService()

export const LessonController = {
  async show(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as { lessonId: string }
    return sendSuccess(
      response,
      await service.showForUser(
        request.auth!.userId,
        request.auth!.role,
        lessonId,
      ),
    )
  },

  async create(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as { moduleId: string }
    const input = request.validated?.body as {
      title: string
      content: string
      order?: number
      videos?: { title?: string | null; url: string; order?: number }[]
    }
    return sendSuccess(
      response,
      await service.create(request.auth!.userId, isAdmin(request), moduleId, input),
      201,
    )
  },

  async addVideo(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as { lessonId: string }
    const input = request.validated?.body as {
      title?: string | null
      url: string
      order?: number
    }
    return sendSuccess(
      response,
      await service.addVideo(request.auth!.userId, isAdmin(request), lessonId, input),
      201,
    )
  },

  async update(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as { lessonId: string }
    const input = request.validated?.body as Partial<Pick<Lesson, 'title' | 'content' | 'order'>>
    return sendSuccess(
      response,
      await service.update(request.auth!.userId, isAdmin(request), lessonId, input),
    )
  },

  async remove(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as { lessonId: string }
    return sendSuccess(
      response,
      await service.remove(request.auth!.userId, isAdmin(request), lessonId),
    )
  },

  async listVideos(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as { lessonId: string }
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      has_title?: boolean
    }
    const result = await service.listVideos(lessonId, {
      page: query.page,
      perPage: query.per_page,
      ...(query.search ? { search: query.search } : {}),
      ...(query.has_title === undefined ? {} : { hasTitle: query.has_title }),
    })
    return sendSuccess(response, result.videos, 200, result.pagination)
  },

  async removeVideo(request: Request, response: Response) {
    const { lessonId, videoId } = request.validated?.params as {
      lessonId: string
      videoId: string
    }
    return sendSuccess(
      response,
      await service.removeVideo(request.auth!.userId, isAdmin(request), lessonId, videoId),
    )
  },

  async updateVideo(request: Request, response: Response) {
    const { lessonId, videoId } = request.validated?.params as {
      lessonId: string
      videoId: string
    }
    const input = request.validated?.body as UpdateLessonVideoRecord
    return sendSuccess(
      response,
      await service.updateVideo(
        request.auth!.userId,
        isAdmin(request),
        lessonId,
        videoId,
        input,
      ),
    )
  },
}
