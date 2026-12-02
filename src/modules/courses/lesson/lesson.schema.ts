import { z } from 'zod'
import {
  basePaginationQuerySchema,
  optionalBooleanQuerySchema,
} from '../../../shared/query-schema.js'

export const moduleIdParamsSchema = z.object({ moduleId: z.string().uuid() })
export const lessonIdParamsSchema = z.object({ lessonId: z.string().uuid() })
export const lessonVideoIdParamsSchema = z.object({
  lessonId: z.string().uuid(),
  videoId: z.string().uuid(),
})

export const createLessonVideoSchema = z.object({
  title: z.string().trim().min(1).max(255).nullable().optional(),
  url: z.string().trim().url().max(500),
  order: z.number().int().min(0).optional(),
})

export const listLessonVideosSchema = basePaginationQuerySchema.extend({
  has_title: optionalBooleanQuerySchema,
})

export const createLessonSchema = z.object({
  title: z.string().trim().min(1).max(255),
  content: z.string().trim().min(1),
  order: z.number().int().min(0).optional(),
  videos: z.array(createLessonVideoSchema).optional(),
})

export const updateLessonSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    content: z.string().trim().min(1).optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ est requis.',
  })

export const updateLessonVideoSchema = z
  .object({
    title: z.string().trim().min(1).max(255).nullable().optional(),
    url: z.string().trim().url().max(500).optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ est requis.',
  })
