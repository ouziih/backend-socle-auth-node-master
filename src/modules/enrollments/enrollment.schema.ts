import { z } from 'zod'
import {
  basePaginationQuerySchema,
  buildDateRangeRefine,
  optionalDateQuerySchema,
} from '../../shared/query-schema.js'
import { COURSE_STATUSES } from '../courses/course.model.js'

export const courseEnrollmentParamsSchema = z.object({ courseId: z.string().uuid() })
export const enrollmentIdParamsSchema = z.object({ enrollmentId: z.string().uuid() })
export const courseProgressParamsSchema = z.object({ courseId: z.string().uuid() })
export const lessonProgressParamsSchema = z.object({
  enrollmentId: z.string().uuid(),
  lessonId: z.string().uuid(),
})
export const enrollLearnerSchema = z.object({ userId: z.string().uuid() })
export const updateProgressSchema = z.object({ isCompleted: z.boolean() })

export const listCourseEnrollmentsSchema = basePaginationQuerySchema
  .extend({
    user_id: z.string().uuid().optional(),
    from: optionalDateQuerySchema,
    to: optionalDateQuerySchema,
  })
  .superRefine(buildDateRangeRefine)

export const listMyEnrollmentsSchema = basePaginationQuerySchema
  .extend({
    course_id: z.string().uuid().optional(),
    course_status: z.enum(COURSE_STATUSES).optional(),
    from: optionalDateQuerySchema,
    to: optionalDateQuerySchema,
  })
  .superRefine(buildDateRangeRefine)

export const listAllEnrollmentsSchema = basePaginationQuerySchema
  .extend({
    course_id: z.string().uuid().optional(),
    user_id: z.string().uuid().optional(),
    search: z.string().trim().min(1).max(100).optional(),
    from: optionalDateQuerySchema,
    to: optionalDateQuerySchema,
  })
  .superRefine(buildDateRangeRefine)
