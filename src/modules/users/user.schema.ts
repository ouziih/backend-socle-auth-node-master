import { z } from 'zod'
import {
  basePaginationQuerySchema,
  buildDateRangeRefine,
  optionalBooleanQuerySchema,
  optionalDateQuerySchema,
} from '../../shared/query-schema.js'
import { passwordSchema } from '../auth/auth.schema.js'
import { USER_ROLES } from './user.model.js'

export const userIdParamsSchema = z.object({ id: z.string().uuid() })

export const listUsersSchema = basePaginationQuerySchema.extend({
  role: z.enum(USER_ROLES).optional(),
  is_active: optionalBooleanQuerySchema,
  is_verified: optionalBooleanQuerySchema,
})

export const listSecurityEventsSchema = basePaginationQuerySchema
  .extend({
    status: z.enum(['success', 'failure']).optional(),
    event_type: z.string().trim().min(1).max(64).optional(),
    from: optionalDateQuerySchema,
    to: optionalDateQuerySchema,
  })
  .superRefine(buildDateRangeRefine)

export const createUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email().max(190),
    password: passwordSchema,
    password_confirmation: z.string(),
    role: z.enum(USER_ROLES),
    is_active: z.boolean().default(true),
    email_verified: z.boolean().default(false),
  })
  .superRefine((data, context) => {
    if (data.password !== data.password_confirmation) {
      context.addIssue({
        code: 'custom',
        path: ['password_confirmation'],
        message: 'Les deux mots de passe ne correspondent pas.',
      })
    }
  })

export const updateRoleSchema = z.object({ role: z.enum(USER_ROLES) })
export const updateActiveSchema = z.object({ is_active: z.boolean() })
