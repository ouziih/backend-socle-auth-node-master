import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { CourseStatus } from '../courses/course.model.js'
import { isAdmin } from '../../utils/utils.js'
import { EnrollmentService } from './enrollment.service.js'

const service = new EnrollmentService()

export const EnrollmentController = {
  async selfEnroll(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    return sendSuccess(
      response,
      await service.selfEnroll(request.auth!.userId, courseId),
      201,
    )
  },

  async unenroll(request: Request, response: Response) {
    const { enrollmentId } = request.validated?.params as { enrollmentId: string }
    return sendSuccess(
      response,
      await service.unenroll(request.auth!.userId, enrollmentId, isAdmin(request)),
    )
  },

  async listCourse(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      user_id?: string
      from?: Date
      to?: Date
    }
    const result = await service.listCourse(request.auth!.userId, courseId, {
      page: query.page,
      perPage: query.per_page,
      ...(query.search ? { search: query.search } : {}),
      ...(query.user_id ? { userId: query.user_id } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
    })
    return sendSuccess(response, result.enrollments, 200, result.pagination)
  },

  async enrollLearner(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const { userId } = request.validated?.body as { userId: string }
    return sendSuccess(
      response,
      await service.enrollLearner(request.auth!.userId, courseId, userId),
      201,
    )
  },

  async listMine(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      course_id?: string
      course_status?: CourseStatus
      from?: Date
      to?: Date
    }
    const result = await service.listMine(request.auth!.userId, {
      page: query.page,
      perPage: query.per_page,
      ...(query.search ? { search: query.search } : {}),
      ...(query.course_id ? { courseId: query.course_id } : {}),
      ...(query.course_status ? { courseStatus: query.course_status } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
    })
    return sendSuccess(response, result.enrollments, 200, result.pagination)
  },

  async listAll(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      course_id?: string
      user_id?: string
      from?: Date
      to?: Date
    }
    const result = await service.listAll({
      page: query.page,
      perPage: query.per_page,
      ...(query.search ? { search: query.search } : {}),
      ...(query.course_id ? { courseId: query.course_id } : {}),
      ...(query.user_id ? { userId: query.user_id } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
    })
    return sendSuccess(response, result.enrollments, 200, result.pagination)
  },

  async listProgress(request: Request, response: Response) {
    const { enrollmentId } = request.validated?.params as { enrollmentId: string }
    return sendSuccess(
      response,
      await service.listProgressForEnrollment(request.auth!.userId, enrollmentId),
    )
  },

  async updateProgress(request: Request, response: Response) {
    const { enrollmentId, lessonId } = request.validated?.params as {
      enrollmentId: string
      lessonId: string
    }
    const { isCompleted } = request.validated?.body as { isCompleted: boolean }
    return sendSuccess(
      response,
      await service.updateProgress(
        request.auth!.userId,
        enrollmentId,
        lessonId,
        isCompleted,
      ),
    )
  },
}
