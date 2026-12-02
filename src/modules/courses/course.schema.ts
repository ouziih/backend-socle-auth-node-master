import { z } from 'zod'
import { optionalBooleanQuerySchema, optionalSearchSchema } from '../../shared/query-schema.js'
import { COURSE_STATUSES } from './course.model.js'

export const courseIdParamsSchema = z.object({ id: z.string().uuid() })

export const createCourseSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(10000).nullable().optional(),
  image: z.string().trim().url().max(500).nullable().optional(),
})

export const updateCourseSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    image: z.string().trim().url().max(500).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ est requis.',
  })

export const paginationCourseSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: optionalSearchSchema,
  teacher_id: z.string().uuid().optional(),
  has_image: optionalBooleanQuerySchema,
  status: z.enum(COURSE_STATUSES).optional(),
  scope: z.enum(['mine', 'all']).optional(),
})