import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import { getPaginationMeta } from '../../utils/utils.js';
import {
  CourseRepository,
  type ICourseRepository,
  type ListCoursesFilters,
} from './course.repository.js'
import type { UserRole } from '../users/user.model.js'
import type { CourseStatus } from './course.model.js'
import { AuditEventRecorder, type IAuditEventRecorder } from '../../shared/audit-event.js'
import { EnrollmentRepository, type IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LiveSession } from '../live-activities/live.model.js'
import { Op } from 'sequelize'

type CourseInput = {
  title: string
  description?: string | null
  image?: string | null
}

type CourseUpdate = {
  title?: string
  description?: string | null
  image?: string | null
}

export type PaginationCourse = {
  page: number
  limit: number
  search?: string
  teacherId?: string
  hasImage?: boolean
  status?: CourseStatus
  scope?: 'mine' | 'all'
}

export type CourseListActor = {
  userId: string
  role: UserRole
  emailVerifiedAt: Date | null
}

export class CourseService {
  constructor(
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly audit: IAuditEventRecorder = new AuditEventRecorder(),
    private readonly enrollments: Pick<IEnrollmentRepository, 'find'> = new EnrollmentRepository(),
  ) {}

  async list(paginationData: PaginationCourse, actor?: CourseListActor) {
    const offset = (paginationData.page - 1) * paginationData.limit
    let status: CourseStatus | undefined = 'PUBLISHED'
    let teacherId = paginationData.teacherId

    if (paginationData.scope === 'mine') {
      if (!actor || !['admin', 'teacher'].includes(actor.role)) {
        throw new ForbiddenError()
      }
      this.requireVerifiedActor(actor)
      teacherId = actor.userId
      status = paginationData.status
    } else if (paginationData.scope === 'all') {
      if (actor?.role !== 'admin') throw new ForbiddenError()
      this.requireVerifiedActor(actor)
      status = paginationData.status
    } else if (paginationData.status && paginationData.status !== 'PUBLISHED') {
      throw new ForbiddenError('Seuls les cours publiés sont accessibles dans le catalogue.')
    }

    const filters: ListCoursesFilters = {
      ...(status ? { status } : {}),
      ...(paginationData.search ? { search: paginationData.search } : {}),
      ...(teacherId ? { teacherId } : {}),
      ...(paginationData.hasImage === undefined ? {} : { hasImage: paginationData.hasImage }),
    }
    const { rows, count } = await this.courses.listAvailable(
      paginationData.limit,
      offset,
      filters,
    )

    const activeSessions = rows.length ? await LiveSession.findAll({
      where: { courseId: { [Op.in]: rows.map((course) => course.id) }, status: 'live' },
      attributes: ['id', 'courseId', 'title'],
    }) : []
    const sessionsByCourse = new Map<string, typeof activeSessions>()
    activeSessions.forEach((item) => {
      const bucket = sessionsByCourse.get(item.courseId) ?? []
      bucket.push(item)
      sessionsByCourse.set(item.courseId, bucket)
    })
    return {
      courses: rows.map((course) => this.addLiveStatus(course.toCourseJSON(), sessionsByCourse.get(course.id) ?? [])),
      pagination: getPaginationMeta(paginationData.page, paginationData.limit, count),
    }
  }

  async show(id: string, actor?: CourseListActor) {
    const course = await this.courses.findById(id, true)
    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }
    const canViewUnpublished =
      actor?.role === 'admin' ||
      (actor?.role === 'teacher' && actor.userId === course.teacherId)
    if (course.status !== 'PUBLISHED' && !canViewUnpublished) {
      throw new NotFoundError('Cours introuvable.')
    }
    if (course.status !== 'PUBLISHED' && actor) this.requireVerifiedActor(actor)

    let includeLessonContent = false
    if (actor?.emailVerifiedAt) {
      if (actor.role === 'admin' || (actor.role === 'teacher' && actor.userId === course.teacherId)) {
        includeLessonContent = true
      } else if (actor.role === 'learner') {
        includeLessonContent = Boolean(await this.enrollments.find(actor.userId, course.id))
      }
    }

    const activeSessions = await LiveSession.findAll({ where: { courseId: course.id, status: 'live' }, attributes: ['id', 'title'] })
    return this.addLiveStatus(course.toCourseJSON(includeLessonContent), activeSessions)
  }

  async create(teacherId: string, input: CourseInput) {
    const course = await this.courses.create({
      teacherId,
      title: input.title,
      description: input.description ?? null,
      image: input.image ?? null,
    })
    await this.audit.record({
      userId: teacherId,
      eventType: 'course.created',
      metadata: { course_id: course.id },
    })
    return course.toCourseJSON()
  }

  async update(userId: string, isAdmin: boolean, id: string, input: CourseUpdate) {
    const course = await this.peuxEditer(userId, isAdmin, id)
    const updated = await this.courses.update(course, input)
    await this.audit.record({
      userId,
      eventType: 'course.updated',
      metadata: { course_id: id, changed_fields: Object.keys(input) },
    })
    return updated.toCourseJSON()
  }

  async remove(userId: string, isAdmin: boolean, id: string) {
    const course = await this.peuxEditer(userId, isAdmin, id)
    if (course.status !== 'DRAFT') {
      throw new ForbiddenError('Seul un brouillon peut être supprimé.')
    }
    await this.courses.delete(course)
    await this.audit.record({
      userId,
      eventType: 'course.deleted',
      metadata: { course_id: id },
    })
    return { message: 'Cours supprimé.' }
  }

  async publish(userId: string, isAdmin: boolean, id: string) {
    const course = await this.peuxEditer(userId, isAdmin, id)
    const updated = await this.courses.updateStatus(course, 'PUBLISHED')
    await this.audit.record({ userId, eventType: 'course.published', metadata: { course_id: id } })
    return updated.toCourseJSON()
  }

  async unpublish(userId: string, isAdmin: boolean, id: string) {
    const course = await this.peuxEditer(userId, isAdmin, id)
    const updated = await this.courses.updateStatus(course, 'DRAFT')
    await this.audit.record({ userId, eventType: 'course.unpublished', metadata: { course_id: id } })
    return updated.toCourseJSON()
  }

  async archive(userId: string, isAdmin: boolean, id: string) {
    const course = await this.peuxEditer(userId, isAdmin, id)
    const updated = await this.courses.updateStatus(course, 'ARCHIVED')
    await this.audit.record({ userId, eventType: 'course.archived', metadata: { course_id: id } })
    return updated.toCourseJSON()
  }

  private requireVerifiedActor(actor: CourseListActor) {
    if (!actor.emailVerifiedAt) {
      throw new ForbiddenError('Vérifiez votre adresse email avant de continuer.')
    }
  }

  private addLiveStatus<T extends Record<string, unknown>>(course: T, liveSessions: Array<{ id: string; title: string }>) {
    return {
      ...course,
      live_status: liveSessions.length ? 'live' : 'none',
      live_session_count: liveSessions.length,
      live_sessions: liveSessions.map((item) => ({ id: item.id, title: item.title })),
    }
  }

  private async peuxEditer(userId: string, isAdmin: boolean, id: string) {
    const course = await this.courses.findById(id)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (!isAdmin && course.teacherId !== userId) {
      throw new ForbiddenError('Vous ne pouvez modifier que vos propres cours.')
    }
    return course
  }
}
