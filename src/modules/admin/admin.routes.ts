import { Router } from 'express'
import {
  authenticate,
  authorize,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { ActivityController } from './activity.controller.js'
import { listActivitySchema } from './activity.schema.js'

export const adminRouter = Router()

adminRouter.use(authenticate, requireVerifiedEmail, authorize('admin'))
adminRouter.get(
  '/activity',
  validateQuery(listActivitySchema),
  asyncHandler(ActivityController.index),
)
