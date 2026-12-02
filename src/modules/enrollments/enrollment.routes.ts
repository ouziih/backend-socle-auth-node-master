import { Router } from 'express'
import {
  authorize,
  authenticate,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { EnrollmentController } from './enrollment.controller.js'
import {
  lessonProgressParamsSchema,
  enrollmentIdParamsSchema,
  listAllEnrollmentsSchema,
  listMyEnrollmentsSchema,
  updateProgressSchema,
} from './enrollment.schema.js'

export const enrollmentRouter = Router()
enrollmentRouter.use(authenticate, requireVerifiedEmail)
enrollmentRouter.get(
  '/',
  authorize('admin'),
  validateQuery(listAllEnrollmentsSchema),
  asyncHandler(EnrollmentController.listAll),
)
enrollmentRouter.get(
  '/me',
  validateQuery(listMyEnrollmentsSchema),
  asyncHandler(EnrollmentController.listMine),
)
enrollmentRouter.delete(
  '/:enrollmentId',
  validateParams(enrollmentIdParamsSchema),
  asyncHandler(EnrollmentController.unenroll),
)
enrollmentRouter.get(
  '/:enrollmentId/progress',
  validateParams(enrollmentIdParamsSchema),
  asyncHandler(EnrollmentController.listProgress),
)
enrollmentRouter.put(
  '/:enrollmentId/lessons/:lessonId/progress',
  validateParams(lessonProgressParamsSchema),
  validateBody(updateProgressSchema),
  asyncHandler(EnrollmentController.updateProgress),
)
