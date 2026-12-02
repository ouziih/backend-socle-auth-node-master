import { z } from 'zod'
import {
  basePaginationQuerySchema,
  buildDateRangeRefine,
  optionalDateQuerySchema,
  optionalSearchSchema,
} from '../../shared/query-schema.js'

export const listActivitySchema = basePaginationQuerySchema
  .extend({
    user_id: z.string().uuid().optional(),
    event_type: z.string().trim().min(1).max(64).optional(),
    status: z.enum(['success', 'failure']).optional(),
    search: optionalSearchSchema,
    from: optionalDateQuerySchema,
    to: optionalDateQuerySchema,
  })
  .superRefine(buildDateRangeRefine)
