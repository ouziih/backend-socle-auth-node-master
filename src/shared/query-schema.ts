import { z } from 'zod'

export const optionalSearchSchema = z
  .string()
  .trim()
  .max(100)
  .transform((value) => value || undefined)
  .optional()

export const optionalBooleanQuerySchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional()

export const optionalDateQuerySchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'Date invalide.',
  })
  .transform((value) => new Date(value))
  .optional()

export const basePaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  search: optionalSearchSchema,
})

export function buildDateRangeRefine(
  data: { from?: Date; to?: Date },
  context: z.RefinementCtx,
) {
  if (data.from && data.to && data.from > data.to) {
    context.addIssue({
      code: 'custom',
      path: ['to'],
      message: 'La date de fin doit être postérieure ou égale à la date de début.',
    })
  }
}
