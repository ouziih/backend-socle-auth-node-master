import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ForbiddenError } from '../../../shared/errors.js'
import { Course } from '../course.model.js'
import type { ICourseRepository } from '../course.repository.js'
import { CourseModule } from './module.model.js'
import type { IModuleRepository } from './module.repository.js'
import { ModuleService } from './module.service.js'
import type { IAuditEventRecorder } from '../../../shared/audit-event.js'

describe('ModuleService', () => {
  let courses: ICourseRepository
  let modules: IModuleRepository
  let service: ModuleService
  let course: Course
  let module: CourseModule
  let audit: IAuditEventRecorder

  beforeEach(() => {
    course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
    }) as Course
    module = Object.assign(Object.create(CourseModule.prototype), {
      id: 'module-1',
      courseId: 'course-1',
      title: 'Module 1',
      order: 0,
      toModuleJSON: () => ({ id: 'module-1', title: 'Module 1', order: 0 }),
    }) as CourseModule
    courses = {
      listPublished: vi.fn(),
      listAvailable: vi.fn(),
      findById: vi.fn().mockResolvedValue(course),
      create: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      delete: vi.fn(),
    }
    modules = {
      findById: vi.fn().mockResolvedValue(module),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue(module),
      delete: vi.fn().mockResolvedValue(undefined),
    }
    audit = { record: vi.fn().mockResolvedValue(undefined) }
    service = new ModuleService(modules, courses, audit)
  })

  it('autorise un administrateur à modifier un module', async () => {
    await service.update('admin-1', true, 'module-1', { title: 'Nouveau titre' })

    expect(modules.update).toHaveBeenCalledWith(module, { title: 'Nouveau titre' })
  })

  it('refuse la modification d’un module par un enseignant', async () => {
    await expect(
      service.update('teacher-1', false, 'module-1', { title: 'Non autorisé' }),
    ).rejects.toThrow(ForbiddenError)
    expect(modules.update).not.toHaveBeenCalled()
  })

  it('autorise un administrateur à définir un module pour un cours', async () => {
    vi.mocked(modules.create).mockResolvedValueOnce(module)

    await service.create('admin-1', true, 'course-1', { title: 'Module 1' })

    expect(modules.create).toHaveBeenCalledWith({
      courseId: 'course-1',
      title: 'Module 1',
      order: 0,
    })
  })

  it('refuse à un enseignant de créer un module', async () => {
    await expect(
      service.create('teacher-1', false, 'course-1', { title: 'Module interdit' }),
    ).rejects.toThrow(ForbiddenError)
    expect(modules.create).not.toHaveBeenCalled()
  })

  it('refuse à un enseignant de supprimer un module', async () => {
    await expect(service.remove('teacher-1', false, 'module-1')).rejects.toThrow(ForbiddenError)
    expect(modules.delete).not.toHaveBeenCalled()
  })

  it('autorise un administrateur à supprimer un module', async () => {
    await service.remove('admin-1', true, 'module-1')

    expect(modules.delete).toHaveBeenCalledWith(module)
  })
})
