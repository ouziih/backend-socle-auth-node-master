import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Course } from './course.model.js'
import { CourseService } from './course.service.js'
import type { ICourseRepository } from './course.repository.js'
import type { IAuditEventRecorder } from '../../shared/audit-event.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'

describe('CourseService', () => {
  let courses: ICourseRepository
  let service: CourseService
  let course: Course
  let audit: IAuditEventRecorder
  let enrollments: Pick<IEnrollmentRepository, 'find'>

  beforeEach(() => {
    course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
      title: 'Ancien titre',
      description: 'Ancienne description',
      status: 'DRAFT',
    }) as Course

    courses = {
      listPublished: vi.fn(),
      listAvailable: vi.fn(),
      findById: vi.fn().mockResolvedValue(course),
      create: vi.fn(),
      update: vi.fn().mockImplementation(async (_course, input) => {
        Object.assign(course, input)
        return course
      }),
      updateStatus: vi.fn(),
      delete: vi.fn(),
    }
    audit = { record: vi.fn().mockResolvedValue(undefined) }
    enrollments = { find: vi.fn().mockResolvedValue(null) }

    service = new CourseService(courses, audit, enrollments)
  })

  it('autorise un professeur à modifier son propre cours', async () => {
    const result = await service.update('teacher-1', false, 'course-1', {
      title: 'Nouveau titre',
    })

    expect(result).toMatchObject({
      id: 'course-1',
      teacher_id: 'teacher-1',
      title: 'Nouveau titre',
      status: 'DRAFT',
    })
    expect(courses.update).toHaveBeenCalledWith(course, {
      title: 'Nouveau titre',
    })
    expect(audit.record).toHaveBeenCalledWith({
      userId: 'teacher-1',
      eventType: 'course.updated',
      metadata: { course_id: 'course-1', changed_fields: ['title'] },
    })
  })

  it('transmet la pagination, la recherche et les filtres lors du listing des cours', async () => {
    vi.mocked(courses.listAvailable).mockResolvedValueOnce({ rows: [course], count: 1 })

    const result = await service.list({
      page: 2,
      limit: 5,
      search: 'titre',
      teacherId: 'teacher-1',
      hasImage: false,
    })

    expect(courses.listAvailable).toHaveBeenCalledWith(5, 5, {
      status: 'PUBLISHED',
      search: 'titre',
      teacherId: 'teacher-1',
      hasImage: false,
    })
    expect(result.courses).toHaveLength(1)
    expect(result.pagination.total).toBe(1)
  })

  it('limite la portée mine au professeur connecté', async () => {
    vi.mocked(courses.listAvailable).mockResolvedValueOnce({ rows: [course], count: 1 })

    await service.list(
      { page: 1, limit: 10, scope: 'mine', status: 'DRAFT' },
      {
        userId: 'teacher-1',
        role: 'teacher',
        emailVerifiedAt: new Date(),
      },
    )

    expect(courses.listAvailable).toHaveBeenCalledWith(10, 0, {
      status: 'DRAFT',
      teacherId: 'teacher-1',
    })
  })

  it('interdit la portée de tous les cours à un non-admin', async () => {
    await expect(
      service.list(
        { page: 1, limit: 10, scope: 'all' },
        { userId: 'teacher-1', role: 'teacher', emailVerifiedAt: new Date() },
      ),
    ).rejects.toThrow()
    expect(courses.listAvailable).not.toHaveBeenCalled()
  })

  it('permet au propriétaire de consulter son brouillon', async () => {
    vi.mocked(courses.findById).mockResolvedValueOnce(course)

    await expect(
      service.show('course-1', {
        userId: 'teacher-1',
        role: 'teacher',
        emailVerifiedAt: new Date(),
      }),
    ).resolves.toMatchObject({ id: 'course-1', status: 'DRAFT' })
    expect(courses.findById).toHaveBeenCalledWith('course-1', true)
  })

  it('inclut le contenu des leçons pour un apprenant inscrit et vérifié', async () => {
    course.status = 'PUBLISHED'
    vi.mocked(enrollments.find).mockResolvedValueOnce({ id: 'enrollment-1' } as Awaited<
      ReturnType<IEnrollmentRepository['find']>
    >)
    const toCourseJSON = vi.spyOn(course, 'toCourseJSON')

    await service.show('course-1', {
      userId: 'learner-1',
      role: 'learner',
      emailVerifiedAt: new Date(),
    })

    expect(enrollments.find).toHaveBeenCalledWith('learner-1', 'course-1')
    expect(toCourseJSON).toHaveBeenCalledWith(true)
  })

  it('n’inclut pas le contenu des leçons pour un apprenant non inscrit', async () => {
    course.status = 'PUBLISHED'
    const toCourseJSON = vi.spyOn(course, 'toCourseJSON')

    await service.show('course-1', {
      userId: 'learner-1',
      role: 'learner',
      emailVerifiedAt: new Date(),
    })

    expect(enrollments.find).toHaveBeenCalledWith('learner-1', 'course-1')
    expect(toCourseJSON).toHaveBeenCalledWith(false)
  })
})
