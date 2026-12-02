import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js'
import { AuditEventRecorder, type IAuditEventRecorder } from '../../shared/audit-event.js'
import { buildPaginationMeta } from '../../utils/utils.js'
import { Op } from 'sequelize'
import { LiveSession } from '../live-activities/live.model.js'
import { CourseRepository, type ICourseRepository } from '../courses/course.repository.js'
import { LessonRepository, type ILessonRepository } from '../courses/lesson/lesson.repository.js'
import { ModuleRepository, type IModuleRepository } from '../courses/module/module.repository.js'
import { UserRepository, type IUserRepository } from '../users/user.repository.js'
import {
  EnrollmentRepository,
  type IEnrollmentRepository,
  type ListAllEnrollmentsInput,
  type ListCourseEnrollmentsInput,
  type ListUserEnrollmentsInput,
} from './enrollment.repository.js'
import {
  LessonProgressRepository,
  type ILessonProgressRepository,
} from './lesson-progress.repository.js'

export class EnrollmentService {
  constructor(
    private readonly enrollments: IEnrollmentRepository = new EnrollmentRepository(),
    private readonly progress: ILessonProgressRepository = new LessonProgressRepository(),
    private readonly users: IUserRepository = new UserRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly lessons: ILessonRepository = new LessonRepository(),
    private readonly modules: IModuleRepository = new ModuleRepository(),
    private readonly audit: IAuditEventRecorder = new AuditEventRecorder(),
  ) {}

  async selfEnroll(userId: string, courseId: string) {
    const user = await this.users.findById(userId)
    if (!user || user.role !== 'learner') {
      throw new ForbiddenError('Seuls les apprenants peuvent s’auto-inscrire.')
    }
    return this.enroll(userId, userId, courseId, 'self')
  }

  async unenroll(userId: string, enrollmentId: string, isAdmin = false) {
    const enrollment = await this.enrollments.findById(enrollmentId)
    if (!enrollment || (!isAdmin && enrollment.userId !== userId)) {
      throw new ForbiddenError('Cette inscription ne vous appartient pas.')
    }

    await this.enrollments.delete(enrollment)
    await this.audit.record({
      userId,
      eventType: 'enrollment.deleted',
      metadata: {
        enrollment_id: enrollment.id,
        course_id: enrollment.courseId,
        source: isAdmin ? 'admin' : 'self',
      },
    })
    return { message: 'Vous avez quitté ce cours.' }
  }

  async enrollLearner(actorId: string, courseId: string, learnerId: string) {
    const course = await this.requireCourseTeacher(actorId, courseId)
    const learner = await this.users.findById(learnerId)
    if (!learner || learner.role !== 'learner') {
      throw new ForbiddenError('L’utilisateur doit être un apprenant.')
    }
    if (course.status !== 'PUBLISHED') {
      throw new NotFoundError('Cours introuvable.')
    }
    return this.enroll(actorId, learnerId, courseId, 'staff')
  }

  async listCourse(
    actorId: string,
    courseId: string,
    input: Omit<ListCourseEnrollmentsInput, 'courseId'> = { page: 1, perPage: 20 },
  ) {
    await this.requireCourseTeacher(actorId, courseId)
    const result = await this.enrollments.listByCourse({
      courseId,
      page: input.page,
      perPage: input.perPage,
      ...(input.search ? { search: input.search } : {}),
      ...(input.userId ? { userId: input.userId } : {}),
      ...(input.from ? { from: input.from } : {}),
      ...(input.to ? { to: input.to } : {}),
    })
    const activeSessions = result.rows.length ? await LiveSession.findAll({
      where: { courseId: { [Op.in]: result.rows.map((item) => item.courseId) }, status: 'live' },
      attributes: ['id', 'courseId'],
    }) : []
    const activeCourseIds = new Set(activeSessions.map((item) => item.courseId))
    return {
      enrollments: result.rows.map((item) => {
        const enrollment = item.toEnrollmentJSON()
        if (enrollment.course) enrollment.course.live_status = activeCourseIds.has(item.courseId) ? 'live' : 'none'
        return enrollment
      }),
      pagination: buildPaginationMeta(input.page, input.perPage, result.count),
    }
  }

  async listMine(
    userId: string,
    input: Omit<ListUserEnrollmentsInput, 'userId'> = { page: 1, perPage: 20 },
  ) {
    const result = await this.enrollments.listByUser({
      userId,
      page: input.page,
      perPage: input.perPage,
      ...(input.search ? { search: input.search } : {}),
      ...(input.courseId ? { courseId: input.courseId } : {}),
      ...(input.courseStatus ? { courseStatus: input.courseStatus } : {}),
      ...(input.from ? { from: input.from } : {}),
      ...(input.to ? { to: input.to } : {}),
    })
    const activeSessions = result.rows.length ? await LiveSession.findAll({
      where: { courseId: { [Op.in]: result.rows.map((item) => item.courseId) }, status: 'live' },
      attributes: ['id', 'courseId'],
    }) : []
    const activeCourseIds = new Set(activeSessions.map((item) => item.courseId))
    return {
      enrollments: result.rows.map((item) => {
        const enrollment = item.toEnrollmentJSON()
        if (enrollment.course) enrollment.course.live_status = activeCourseIds.has(item.courseId) ? 'live' : 'none'
        return enrollment
      }),
      pagination: buildPaginationMeta(input.page, input.perPage, result.count),
    }
  }

  async listAll(input: ListAllEnrollmentsInput) {
    const result = await this.enrollments.listAll(input)
    return {
      enrollments: result.rows.map((item) => item.toEnrollmentJSON()),
      pagination: buildPaginationMeta(input.page, input.perPage, result.count),
    }
  }

  async listProgressForEnrollment(userId: string, enrollmentId: string) {
    const enrollment = await this.enrollments.findById(enrollmentId)
    if (!enrollment || enrollment.userId !== userId) {
      throw new ForbiddenError('Cette inscription ne vous appartient pas.')
    }

    const course = await this.courses.findById(enrollment.courseId, true)
    if (!course) throw new NotFoundError('Cours introuvable.')
    const lessonIds = (course.modules ?? []).flatMap((module) =>
      (module.lessons ?? []).map((lesson) => lesson.id),
    )
    const progress = await this.progress.listForLessons(lessonIds, [userId])
    const completedLessons = progress.filter((item) => item.isCompleted).length

    return {
      enrollment_id: enrollment.id,
      course_id: course.id,
      progress: progress.map((item) => item.toProgressJSON()),
      summary: {
        total_lessons: lessonIds.length,
        completed_lessons: completedLessons,
        percentage: lessonIds.length
          ? Math.round((completedLessons / lessonIds.length) * 100)
          : 0,
      },
    }
  }

  async courseProgress(
    actorId: string,
    courseId: string,
    page: number,
    perPage: number,
  ) {
    await this.requireCourseTeacher(actorId, courseId)
    const course = await this.courses.findById(courseId, true)
    if (!course) throw new NotFoundError('Cours introuvable.')

    const result = await this.enrollments.listByCourse({
      courseId,
      page,
      perPage,
    })
    const userIds = result.rows.map((enrollment) => enrollment.userId)
    const lessonIds = (course.modules ?? []).flatMap((module) =>
      (module.lessons ?? []).map((lesson) => lesson.id),
    )
    const progress = await this.progress.listForLessons(lessonIds, userIds)
    const completedByUser = new Map<string, number>()

    for (const item of progress) {
      if (item.isCompleted) {
        completedByUser.set(item.userId, (completedByUser.get(item.userId) ?? 0) + 1)
      }
    }

    return {
      course_id: courseId,
      total_lessons: lessonIds.length,
      enrollments: result.rows.map((enrollment) => {
        const completedLessons = completedByUser.get(enrollment.userId) ?? 0
        return {
          ...enrollment.toEnrollmentJSON(),
          progress: {
            completed_lessons: completedLessons,
            total_lessons: lessonIds.length,
            percentage: lessonIds.length
              ? Math.round((completedLessons / lessonIds.length) * 100)
              : 0,
          },
        }
      }),
      pagination: buildPaginationMeta(page, perPage, result.count),
    }
  }

  async updateProgress(
    userId: string,
    enrollmentId: string,
    lessonId: string,
    isCompleted: boolean,
  ) {
    const currentEnrollment = await this.enrollments.findById(enrollmentId)
    if (!currentEnrollment || currentEnrollment.userId !== userId) {
      throw new ForbiddenError('Cette inscription ne vous appartient pas.')
    }
    const lesson = await this.lessons.findById(lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')
    const module = await this.modules.findById(lesson.moduleId)
    if (!module) throw new NotFoundError('Module introuvable.')
    const course = await this.courses.findById(module.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (currentEnrollment.courseId !== course.id) {
      throw new ForbiddenError('Cette leçon n’appartient pas à votre cours.')
    }
    const current = await this.progress.find(userId, lessonId)
    const result = current
      ? await this.progress.update(current, isCompleted)
      : await this.progress.create(userId, lessonId, isCompleted)
    await this.audit.record({
      userId,
      eventType: 'lesson_progress.updated',
      metadata: {
        enrollment_id: enrollmentId,
        course_id: course.id,
        lesson_id: lessonId,
        is_completed: isCompleted,
      },
    })
    return result.toProgressJSON()
  }

  private async enroll(
    actorId: string,
    learnerId: string,
    courseId: string,
    source: 'self' | 'staff',
  ) {
    const course = await this.courses.findById(courseId)
    if (!course || course.status !== 'PUBLISHED') {
      throw new NotFoundError('Cours introuvable.')
    }
    if (await this.enrollments.find(learnerId, courseId)) {
      throw new ConflictError('Cet apprenant est déjà inscrit à ce cours.')
    }
    const enrollment = await this.enrollments.create(learnerId, courseId)
    await this.audit.record({
      userId: actorId,
      eventType: 'enrollment.created',
      metadata: {
        enrollment_id: enrollment.id,
        learner_id: learnerId,
        course_id: courseId,
        source,
      },
    })
    return enrollment.toEnrollmentJSON()
  }

  private async requireCourseTeacher(actorId: string, courseId: string) {
    const actor = await this.users.findById(actorId)
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (!actor || (actor.role !== 'admin' && course.teacherId !== actorId)) {
      throw new ForbiddenError()
    }
    return course
  }
}
