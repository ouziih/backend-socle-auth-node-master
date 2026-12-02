import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Course } from '../course.model.js'
import type { ICourseRepository } from '../course.repository.js'
import { CourseModule } from '../module/module.model.js'
import type { IModuleRepository } from '../module/module.repository.js'
import { Lesson } from './lesson.model.js'
import type { ILessonRepository } from './lesson.repository.js'
import { LessonVideo } from './lesson-video.model.js'
import type { ILessonVideoRepository } from './lesson-video.repository.js'
import { LessonService } from './lesson.service.js'
import { ForbiddenError, NotFoundError } from '../../../shared/errors.js'
import type { IEnrollmentRepository } from '../../enrollments/enrollment.repository.js'
import { Enrollment } from '../../enrollments/enrollment.model.js'
import type { IAuditEventRecorder } from '../../../shared/audit-event.js'

describe('LessonService', () => {
  let lessonsRepo: ILessonRepository
  let coursesRepo: ICourseRepository
  let modulesRepo: IModuleRepository
  let lessonVideosRepo: ILessonVideoRepository
  let enrollmentsRepo: IEnrollmentRepository
  let audit: IAuditEventRecorder
  let service: LessonService

  let course: Course
  let module: CourseModule
  let lesson: Lesson
  let video: LessonVideo

  beforeEach(() => {
    course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
      title: 'Cours TS',
      status: 'DRAFT',
    }) as Course

    module = Object.assign(Object.create(CourseModule.prototype), {
      id: 'module-1',
      courseId: 'course-1',
      title: 'Module 1',
      order: 0,
    }) as CourseModule

    lesson = Object.assign(Object.create(Lesson.prototype), {
      id: 'lesson-1',
      moduleId: 'module-1',
      title: 'Lesson 1',
      content: 'Contenu 1',
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as Lesson

    video = Object.assign(Object.create(LessonVideo.prototype), {
      id: 'video-1',
      lessonId: 'lesson-1',
      title: 'Vidéo 1',
      url: 'https://example.com/video1.mp4',
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as LessonVideo

    coursesRepo = {
      findById: vi.fn().mockResolvedValue(course),
      listPublished: vi.fn(),
      listAvailable: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      delete: vi.fn(),
    }

    modulesRepo = {
      findById: vi.fn().mockResolvedValue(module),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue(module),
      delete: vi.fn().mockResolvedValue(undefined),
    }

    lessonsRepo = {
      findById: vi.fn().mockResolvedValue(lesson),
      create: vi.fn().mockImplementation(async (data) => {
        return Object.assign(Object.create(Lesson.prototype), {
          id: 'lesson-1',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }) as Lesson
      }),
      update: vi.fn().mockResolvedValue(lesson),
      delete: vi.fn().mockResolvedValue(undefined),
    }

    lessonVideosRepo = {
      findById: vi.fn().mockResolvedValue(video),
      listByLessonId: vi.fn().mockResolvedValue({ rows: [video], count: 1 }),
      create: vi.fn().mockResolvedValue(video),
      bulkCreate: vi.fn().mockResolvedValue([video]),
      update: vi.fn().mockResolvedValue(video),
      delete: vi.fn().mockResolvedValue(undefined),
    }

    enrollmentsRepo = {
      find: vi.fn().mockResolvedValue(
        Object.assign(Object.create(Enrollment.prototype), { id: 'enrollment-1' }) as Enrollment,
      ),
      findById: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      listByCourse: vi.fn(),
      listByUser: vi.fn(),
      listAll: vi.fn(),
    }
    audit = { record: vi.fn().mockResolvedValue(undefined) }

    service = new LessonService(
      lessonsRepo,
      coursesRepo,
      modulesRepo,
      lessonVideosRepo,
      enrollmentsRepo,
      audit,
    )
  })

  describe('création de leçon avec vidéos', () => {
    it('crée une leçon avec vidéos associées', async () => {
      const result = await service.create('teacher-1', false, 'module-1', {
        title: 'Nouvelle leçon',
        content: 'Contenu',
        videos: [
          {
            title: 'Vidéo 1',
            url: 'https://example.com/video1.mp4',
            order: 0,
          },
        ],
      })

      expect(result.title).toBe('Nouvelle leçon')
      expect(result.videos).toHaveLength(1)
      expect(result.videos?.[0]?.url).toBe('https://example.com/video1.mp4')
      expect(lessonVideosRepo.bulkCreate).toHaveBeenCalled()
    })
  })

  describe('gestion des vidéos de leçon', () => {
    it('autorise le professeur propriétaire à ajouter une vidéo', async () => {
      const result = await service.addVideo('teacher-1', false, 'lesson-1', {
        title: 'Vidéo 1',
        url: 'https://example.com/video1.mp4',
        order: 0,
      })

      expect(result.id).toBe('video-1')
      expect(result.url).toBe('https://example.com/video1.mp4')
      expect(lessonVideosRepo.create).toHaveBeenCalledWith({
        lessonId: 'lesson-1',
        title: 'Vidéo 1',
        url: 'https://example.com/video1.mp4',
        order: 0,
      })
    })

    it('refuse à un autre professeur d’ajouter une vidéo', async () => {
      await expect(
        service.addVideo('other-teacher', false, 'lesson-1', {
          url: 'https://example.com/video1.mp4',
        }),
      ).rejects.toThrow(ForbiddenError)
    })

    it('autorise un admin à ajouter une vidéo à un cours d’un autre professeur', async () => {
      const result = await service.addVideo('admin-id', true, 'lesson-1', {
        url: 'https://example.com/video1.mp4',
      })

      expect(result.id).toBe('video-1')
      expect(lessonVideosRepo.create).toHaveBeenCalled()
    })

    it('liste, filtre et pagine les vidéos d’une leçon', async () => {
      const result = await service.listVideos('lesson-1', {
        page: 2,
        perPage: 5,
        search: 'Vidéo',
        hasTitle: true,
      })
      expect(result.videos).toHaveLength(1)
      expect(result.videos[0]?.id).toBe('video-1')
      expect(result.pagination).toEqual({
        page: 2,
        per_page: 5,
        total: 1,
        total_pages: 1,
      })
      expect(lessonVideosRepo.listByLessonId).toHaveBeenCalledWith({
        lessonId: 'lesson-1',
        page: 2,
        perPage: 5,
        search: 'Vidéo',
        hasTitle: true,
      })
    })

    it('supprime une vidéo si le professeur est le propriétaire', async () => {
      const result = await service.removeVideo('teacher-1', false, 'lesson-1', 'video-1')
      expect(result).toEqual({ message: 'Vidéo supprimée.' })
      expect(lessonVideosRepo.delete).toHaveBeenCalledWith(video)
    })

    it('modifie une vidéo appartenant à la leçon du professeur', async () => {
      const result = await service.updateVideo('teacher-1', false, 'lesson-1', 'video-1', {
        title: 'Nouvelle vidéo',
      })

      expect(result.title).toBe('Vidéo 1')
      expect(lessonVideosRepo.update).toHaveBeenCalledWith(video, {
        title: 'Nouvelle vidéo',
      })
    })

    it('échoue si la leçon est introuvable', async () => {
      vi.mocked(lessonsRepo.findById).mockResolvedValueOnce(null)
      await expect(
        service.addVideo('teacher-1', false, 'unknown-lesson', {
          url: 'https://example.com/video.mp4',
        }),
      ).rejects.toThrow(NotFoundError)
    })

    it('refuse la lecture du contenu d’une leçon sans inscription', async () => {
      vi.mocked(enrollmentsRepo.find).mockResolvedValueOnce(null)

      await expect(
        service.showForUser('learner-1', 'learner', 'lesson-1'),
      ).rejects.toThrow(NotFoundError)
    })

    it('autorise un apprenant inscrit à lire le contenu d’une leçon', async () => {
      const result = await service.showForUser('learner-1', 'learner', 'lesson-1')

      expect(result).toMatchObject({
        id: 'lesson-1',
        content: 'Contenu 1',
      })
      expect(enrollmentsRepo.find).toHaveBeenCalledWith('learner-1', 'course-1')
    })
  })
})
