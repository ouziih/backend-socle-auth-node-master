import { Router } from 'express'
import {
  authenticate,
  authorize,
  optionalAuthenticate,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseController } from './course.controller.js'
import { ModuleController } from './module/module.controller.js'
import { createModuleSchema, updateModuleSchema } from './module/module.schema.js'
import { LessonController } from './lesson/lesson.controller.js'
import {
  createLessonSchema,
  createLessonVideoSchema,
  lessonIdParamsSchema,
  lessonVideoIdParamsSchema,
  listLessonVideosSchema,
  moduleIdParamsSchema,
  updateLessonSchema,
  updateLessonVideoSchema,
} from './lesson/lesson.schema.js'
import { EnrollmentController } from '../enrollments/enrollment.controller.js'
import {
  courseEnrollmentParamsSchema,
  enrollLearnerSchema,
  listCourseEnrollmentsSchema,
} from '../enrollments/enrollment.schema.js'
import { basePaginationQuerySchema } from '../../shared/query-schema.js'
import {
  courseIdParamsSchema,
  createCourseSchema,
  paginationCourseSchema,
  updateCourseSchema,
} from './course.schema.js'

export const courseRouter = Router()

courseRouter.get(
  '/',
  optionalAuthenticate,
  validateQuery(paginationCourseSchema), 
  asyncHandler(CourseController.index))

courseRouter.get(
  '/:id',
  optionalAuthenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.show),
)

courseRouter.get(
  '/lessons/:lessonId/videos',
  validateParams(lessonIdParamsSchema),
  validateQuery(listLessonVideosSchema),
  asyncHandler(LessonController.listVideos),
)
courseRouter.get(
  '/lessons/:lessonId',
  authenticate,
  requireVerifiedEmail,
  validateParams(lessonIdParamsSchema),
  asyncHandler(LessonController.show),
)

courseRouter.post(
  '/:courseId/enroll',
  authenticate,
  requireVerifiedEmail,
  validateParams(courseEnrollmentParamsSchema),
  asyncHandler(EnrollmentController.selfEnroll),
)

courseRouter.use(authenticate, requireVerifiedEmail, authorize('admin', 'teacher'))
courseRouter.post(
  '/',
  validateBody(createCourseSchema),
  asyncHandler(CourseController.create),
)
courseRouter.patch(
  '/:id',
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(CourseController.update),
)
courseRouter.delete(
  '/:id',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.remove),
)
courseRouter.post(
  '/:id/publish',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.publish),
)

courseRouter.post(
  '/:id/unpublish',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.unpublish),
)
courseRouter.post(
  '/:id/archive',
  authorize('admin'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.archive),
)
courseRouter.post(
  '/:id/modules',
  authorize('admin'),
  validateParams(courseIdParamsSchema),
  validateBody(createModuleSchema),
  asyncHandler(ModuleController.create),
)
courseRouter.patch(
  '/modules/:moduleId',
  authorize('admin'),
  validateParams(moduleIdParamsSchema),
  validateBody(updateModuleSchema),
  asyncHandler(ModuleController.update),
)
courseRouter.delete(
  '/modules/:moduleId',
  authorize('admin'),
  validateParams(moduleIdParamsSchema),
  asyncHandler(ModuleController.remove),
)
courseRouter.post(
  '/modules/:moduleId/lessons',
  validateParams(moduleIdParamsSchema),
  validateBody(createLessonSchema),
  asyncHandler(LessonController.create),
)
courseRouter.patch(
  '/lessons/:lessonId',
  validateParams(lessonIdParamsSchema),
  validateBody(updateLessonSchema),
  asyncHandler(LessonController.update),
)
courseRouter.delete(
  '/lessons/:lessonId',
  validateParams(lessonIdParamsSchema),
  asyncHandler(LessonController.remove),
)
courseRouter.post(
  '/lessons/:lessonId/videos',
  validateParams(lessonIdParamsSchema),
  validateBody(createLessonVideoSchema),
  asyncHandler(LessonController.addVideo),
)
courseRouter.delete(
  '/lessons/:lessonId/videos/:videoId',
  validateParams(lessonVideoIdParamsSchema),
  asyncHandler(LessonController.removeVideo),
)
courseRouter.patch(
  '/lessons/:lessonId/videos/:videoId',
  validateParams(lessonVideoIdParamsSchema),
  validateBody(updateLessonVideoSchema),
  asyncHandler(LessonController.updateVideo),
)
courseRouter.get(
  '/:courseId/enrollments',
  validateParams(courseEnrollmentParamsSchema),
  validateQuery(listCourseEnrollmentsSchema),
  asyncHandler(EnrollmentController.listCourse),
)
courseRouter.get(
  '/:courseId/progress',
  validateParams(courseEnrollmentParamsSchema),
  validateQuery(basePaginationQuerySchema),
  asyncHandler(CourseController.progress),
)
courseRouter.post(
  '/:courseId/enrollments',
  validateParams(courseEnrollmentParamsSchema),
  validateBody(enrollLearnerSchema),
  asyncHandler(EnrollmentController.enrollLearner),
)
