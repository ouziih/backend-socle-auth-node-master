import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ForbiddenError } from '../../shared/errors.js'
import { Course } from '../courses/course.model.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { ILessonRepository } from '../courses/lesson/lesson.repository.js'
import type { IModuleRepository } from '../courses/module/module.repository.js'
import { User } from '../users/user.model.js'
import type { IUserRepository } from '../users/user.repository.js'
import { Enrollment } from './enrollment.model.js'
import { LessonProgress } from './lesson-progress.model.js'
import type { IEnrollmentRepository } from './enrollment.repository.js'
import { EnrollmentService } from './enrollment.service.js'
import type { ILessonProgressRepository } from './lesson-progress.repository.js'
import type { IAuditEventRecorder } from '../../shared/audit-event.js'
import { Lesson } from '../courses/lesson/lesson.model.js'
import { CourseModule } from '../courses/module/module.model.js'

describe('EnrollmentService', () => {
  let enrollmentsRepo: IEnrollmentRepository
  let progressRepo: ILessonProgressRepository
  let usersRepo: IUserRepository
  let coursesRepo: ICourseRepository
  let lessonsRepo: ILessonRepository
  let modulesRepo: IModuleRepository
  let service: EnrollmentService
  let audit: IAuditEventRecorder

  let teacher: User
  let course: Course
  let enrollment: Enrollment

  beforeEach(() => {
    teacher = Object.assign(Object.create(User.prototype), {
      id: 'teacher-1',
      name: 'Professeur',
      email: 'prof@example.com',
      role: 'teacher',
    }) as User

    course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
      title: 'Node.js Avancé',
      status: 'PUBLISHED',
    }) as Course

    enrollment = Object.assign(Object.create(Enrollment.prototype), {
      id: 'enrollment-1',
      userId: 'learner-1',
      courseId: 'course-1',
      user: { id: 'learner-1', name: 'Awa Ndiaye', email: 'awa@example.com' },
      course: { id: 'course-1', title: 'Node.js Avancé', status: 'PUBLISHED' },
      createdAt: new Date('2026-11-15T10:00:00Z'),
      updatedAt: new Date('2026-11-15T10:00:00Z'),
    }) as Enrollment

    enrollmentsRepo = {
      find: vi.fn(),
      findById: vi.fn().mockResolvedValue(enrollment),
      create: vi.fn(),
      delete: vi.fn(),
      listByCourse: vi.fn().mockResolvedValue({ rows: [enrollment], count: 1 }),
      listByUser: vi.fn().mockResolvedValue({ rows: [enrollment], count: 1 }),
      listAll: vi.fn().mockResolvedValue({ rows: [enrollment], count: 1 }),
    }
    progressRepo = {
      find: vi.fn(),
      listForLessons: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      update: vi.fn(),
    }
    usersRepo = {
      findById: vi.fn().mockResolvedValue(teacher),
    } as unknown as IUserRepository
    coursesRepo = {
      findById: vi.fn().mockResolvedValue(course),
    } as unknown as ICourseRepository
    lessonsRepo = {
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    modulesRepo = {
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    audit = { record: vi.fn().mockResolvedValue(undefined) }

    service = new EnrollmentService(
      enrollmentsRepo,
      progressRepo,
      usersRepo,
      coursesRepo,
      lessonsRepo,
      modulesRepo,
      audit,
    )
  })

  it('liste, recherche, filtre et pagine les inscriptions d’un cours', async () => {
    const result = await service.listCourse('teacher-1', 'course-1', {
      page: 2,
      perPage: 10,
      search: 'awa',
      userId: 'learner-1',
    })

    expect(enrollmentsRepo.listByCourse).toHaveBeenCalledWith({
      courseId: 'course-1',
      page: 2,
      perPage: 10,
      search: 'awa',
      userId: 'learner-1',
    })
    expect(result.enrollments).toHaveLength(1)
    expect(result.enrollments[0]?.user).toEqual({
      id: 'learner-1',
      name: 'Awa Ndiaye',
      email: 'awa@example.com',
    })
    expect(result.pagination).toEqual({
      page: 2,
      per_page: 10,
      total: 1,
      total_pages: 1,
    })
  })

  it('liste, recherche, filtre et pagine mes inscriptions', async () => {
    const result = await service.listMine('learner-1', {
      page: 1,
      perPage: 5,
      search: 'Node',
      courseStatus: 'PUBLISHED',
    })

    expect(enrollmentsRepo.listByUser).toHaveBeenCalledWith({
      userId: 'learner-1',
      page: 1,
      perPage: 5,
      search: 'Node',
      courseStatus: 'PUBLISHED',
    })
    expect(result.enrollments).toHaveLength(1)
    expect(result.enrollments[0]?.course).toEqual({
      id: 'course-1',
      title: 'Node.js Avancé',
      status: 'PUBLISHED',
    })
    expect(result.pagination).toEqual({
      page: 1,
      per_page: 5,
      total: 1,
      total_pages: 1,
    })
  })

  it('permet à un apprenant de quitter son cours et journalise la suppression', async () => {
    const result = await service.unenroll('learner-1', 'enrollment-1')

    expect(result).toEqual({ message: 'Vous avez quitté ce cours.' })
    expect(enrollmentsRepo.delete).toHaveBeenCalledWith(enrollment)
    expect(audit.record).toHaveBeenCalledWith({
      userId: 'learner-1',
      eventType: 'enrollment.deleted',
      metadata: {
        enrollment_id: 'enrollment-1',
        course_id: 'course-1',
        source: 'self',
      },
    })
  })

  it('empêche un apprenant de supprimer une inscription qui ne lui appartient pas', async () => {
    await expect(
      service.unenroll('other-learner', 'enrollment-1'),
    ).rejects.toThrow(ForbiddenError)
    expect(enrollmentsRepo.delete).not.toHaveBeenCalled()
  })

  it('permet à un administrateur de retirer une inscription', async () => {
    await service.unenroll('admin-1', 'enrollment-1', true)

    expect(enrollmentsRepo.delete).toHaveBeenCalledWith(enrollment)
    expect(audit.record).toHaveBeenCalledWith({
      userId: 'admin-1',
      eventType: 'enrollment.deleted',
      metadata: {
        enrollment_id: 'enrollment-1',
        course_id: 'course-1',
        source: 'admin',
      },
    })
  })

  it('refuse la mise à jour de progression d’une inscription appartenant à un autre utilisateur', async () => {
    await expect(
      service.updateProgress('other-learner', 'enrollment-1', 'lesson-1', true),
    ).rejects.toThrow(ForbiddenError)
  })

  it('journalise la progression mise à jour par l’apprenant', async () => {
    const lesson = Object.assign(Object.create(Lesson.prototype), {
      id: 'lesson-1',
      moduleId: 'module-1',
    }) as Lesson
    const module = Object.assign(Object.create(CourseModule.prototype), {
      id: 'module-1',
      courseId: 'course-1',
    }) as CourseModule
    const progress = Object.assign(Object.create(LessonProgress.prototype), {
      userId: 'learner-1',
      lessonId: 'lesson-1',
      isCompleted: true,
      toProgressJSON: () => ({ lesson_id: 'lesson-1', is_completed: true }),
    }) as LessonProgress
    vi.mocked(lessonsRepo.findById).mockResolvedValueOnce(lesson)
    vi.mocked(modulesRepo.findById).mockResolvedValueOnce(module)
    vi.mocked(progressRepo.find).mockResolvedValueOnce(null)
    vi.mocked(progressRepo.create).mockResolvedValueOnce(progress)

    await service.updateProgress('learner-1', 'enrollment-1', 'lesson-1', true)

    expect(audit.record).toHaveBeenCalledWith({
      userId: 'learner-1',
      eventType: 'lesson_progress.updated',
      metadata: {
        enrollment_id: 'enrollment-1',
        course_id: 'course-1',
        lesson_id: 'lesson-1',
        is_completed: true,
      },
    })
  })

  it('retourne la progression de sa propre inscription avec le résumé du cours', async () => {
    const progress = Object.assign(Object.create(LessonProgress.prototype), {
      userId: 'learner-1',
      lessonId: 'lesson-1',
      isCompleted: true,
      toProgressJSON: () => ({ lesson_id: 'lesson-1', is_completed: true }),
    }) as LessonProgress
    vi.mocked(coursesRepo.findById).mockResolvedValue(
      Object.assign(course, {
        modules: [{ lessons: [{ id: 'lesson-1' }, { id: 'lesson-2' }] }],
      }) as Course,
    )
    vi.mocked(progressRepo.listForLessons).mockResolvedValueOnce([progress])

    const result = await service.listProgressForEnrollment('learner-1', 'enrollment-1')

    expect(result.summary).toEqual({
      total_lessons: 2,
      completed_lessons: 1,
      percentage: 50,
    })
    expect(progressRepo.listForLessons).toHaveBeenCalledWith(
      ['lesson-1', 'lesson-2'],
      ['learner-1'],
    )
  })

  it('retourne la progression paginée des apprenants d’un cours au professeur propriétaire', async () => {
    const progress = Object.assign(Object.create(LessonProgress.prototype), {
      userId: 'learner-1',
      lessonId: 'lesson-1',
      isCompleted: true,
    }) as LessonProgress
    vi.mocked(coursesRepo.findById).mockResolvedValue(
      Object.assign(course, {
        modules: [{ lessons: [{ id: 'lesson-1' }, { id: 'lesson-2' }] }],
      }) as Course,
    )
    vi.mocked(progressRepo.listForLessons).mockResolvedValueOnce([progress])

    const result = await service.courseProgress('teacher-1', 'course-1', 1, 20)

    expect(result.enrollments[0]?.progress).toEqual({
      completed_lessons: 1,
      total_lessons: 2,
      percentage: 50,
    })
  })
})
