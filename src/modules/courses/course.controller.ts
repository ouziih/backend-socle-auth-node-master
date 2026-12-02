import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { CourseService } from './course.service.js'
import { isAdmin } from '../../utils/utils.js';
import { EnrollmentService } from '../enrollments/enrollment.service.js'


const service = new CourseService()
const enrollmentService = new EnrollmentService()


export const CourseController = {
  async index(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      limit: number
      search?: string
      teacher_id?: string
      has_image?: boolean
      status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
      scope?: 'mine' | 'all'
    }
    const { courses, pagination } = await service.list({
      page: query.page,
      limit: query.limit,
      ...(query.search ? { search: query.search } : {}),
      ...(query.teacher_id ? { teacherId: query.teacher_id } : {}),
      ...(query.has_image === undefined ? {} : { hasImage: query.has_image }),
      ...(query.status ? { status: query.status } : {}),
      ...(query.scope ? { scope: query.scope } : {}),
    }, request.auth)
    return sendSuccess(response, {
      courses: courses,
      pagination: {
        totalPage: pagination.totalPages,
        page: pagination.page,
        limit: pagination.limit,
        total: pagination.total,
        hasNextPage: pagination.hasNextPage,
        hasPreviewPage: pagination.hasPreviousPage,
      },
    })
  },

  async create(request: Request, response: Response) {
    const input = request.validated?.body as {
      title: string
      description?: string | null
      image?: string | null
    }
    return sendSuccess(
      response,
      await service.create(request.auth!.userId, {
        title: input.title,
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.image === undefined ? {} : { image: input.image }),
      }),
      201,
    )
  },

  async show(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(response, await service.show(id, request.auth))
  },

  async update(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as {
      title?: string
      description?: string | null
      image?: string | null
    }
    return sendSuccess(
      response,
      await service.update(request.auth!.userId, isAdmin(request), id, {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.image === undefined ? {} : { image: input.image }),
      }),
    )
  },

  async remove(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(
      response,
      await service.remove(request.auth!.userId, isAdmin(request), id),
    )
  },

  async publish(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(
      response,
      await service.publish(request.auth!.userId, isAdmin(request), id),
    )
  },

  async unpublish(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(
      response,
      await service.unpublish(request.auth!.userId, isAdmin(request), id),
    )
  },

  async archive(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(
      response,
      await service.archive(request.auth!.userId, isAdmin(request), id),
    )
  },

  async progress(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const query = request.validated?.query as { page: number; per_page: number }
    return sendSuccess(
      response,
      await enrollmentService.courseProgress(
        request.auth!.userId,
        courseId,
        query.page,
        query.per_page,
      ),
    )
  },
}
