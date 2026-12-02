import { z } from 'zod'

export const createModuleSchema = z.object({
  title: z.string().trim().min(1).max(255),
  order: z.number().int().min(0).optional(),
})

export const updateModuleSchema = createModuleSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ est requis.',
  })
