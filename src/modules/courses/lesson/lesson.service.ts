import { ForbiddenError, NotFoundError } from '../../../shared/errors.js'
import { AuditEventRecorder, type IAuditEventRecorder } from '../../../shared/audit-event.js'
import { buildPaginationMeta } from '../../../utils/utils.js'
import { CourseRepository, type ICourseRepository } from '../course.repository.js'
import { ModuleRepository, type IModuleRepository } from '../module/module.repository.js'
import { LessonRepository, type ILessonRepository } from './lesson.repository.js'
import {
  EnrollmentRepository,
  type IEnrollmentRepository,
} from '../../enrollments/enrollment.repository.js'
import type { UserRole } from '../../users/user.model.js'
import {
  LessonVideoRepository,
  type ILessonVideoRepository,
  type ListLessonVideosInput,
  type UpdateLessonVideoRecord,
} from './lesson-video.repository.js'

type LessonVideoInput = {
  title?: string | null
  url: string
  order?: number
}

type LessonInput = {
  title: string
  content: string
  order?: number
  videos?: LessonVideoInput[]
}

type LessonUpdate = Partial<Pick<LessonInput, 'title' | 'content' | 'order'>>

export class LessonService {
  constructor(
    private readonly lessons: ILessonRepository = new LessonRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly modules: IModuleRepository = new ModuleRepository(),
    private readonly lessonVideos: ILessonVideoRepository = new LessonVideoRepository(),
    private readonly enrollments: IEnrollmentRepository = new EnrollmentRepository(),
    private readonly audit: IAuditEventRecorder = new AuditEventRecorder(),
  ) {}

  async create(userId: string, isAdmin: boolean, moduleId: string, input: LessonInput) {
    const module = await this.modules.findById(moduleId)
    if (!module) throw new NotFoundError('Module introuvable.')

    const course = await this.courses.findById(module.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (!isAdmin && course.teacherId !== userId) {
      throw new ForbiddenError('Vous ne pouvez modifier que vos propres cours.')
    }

    const lesson = await this.lessons.create({
      moduleId,
      title: input.title,
      content: input.content,
      order: input.order ?? 0,
    })

    if (input.videos && input.videos.length > 0) {
      const createdVideos = await this.lessonVideos.bulkCreate(
        input.videos.map((video) => ({
          lessonId: lesson.id,
          title: video.title ?? null,
          url: video.url,
          order: video.order ?? 0,
        })),
      )
      lesson.videos = createdVideos
    }

    await this.audit.record({
      userId,
      eventType: 'lesson.created',
      metadata: {
        course_id: course.id,
        module_id: moduleId,
        lesson_id: lesson.id,
        video_count: input.videos?.length ?? 0,
      },
    })
    return lesson.toLessonJSON()
  }

  async addVideo(userId: string, isAdmin: boolean, lessonId: string, input: LessonVideoInput) {
    await this.verifyLessonAccess(userId, isAdmin, lessonId)

    const video = await this.lessonVideos.create({
      lessonId,
      title: input.title ?? null,
      url: input.url,
      order: input.order ?? 0,
    })

    await this.audit.record({
      userId,
      eventType: 'lesson_video.created',
      metadata: { lesson_id: lessonId, video_id: video.id },
    })
    return video.toLessonVideoJSON()
  }

  async update(userId: string, isAdmin: boolean, lessonId: string, input: LessonUpdate) {
    const { lesson } = await this.verifyLessonAccess(userId, isAdmin, lessonId)
    const updated = await this.lessons.update(lesson, input)
    await this.audit.record({
      userId,
      eventType: 'lesson.updated',
      metadata: { lesson_id: lessonId, changed_fields: Object.keys(input) },
    })
    return updated.toLessonJSON()
  }

  async remove(userId: string, isAdmin: boolean, lessonId: string) {
    const { lesson } = await this.verifyLessonAccess(userId, isAdmin, lessonId)
    await this.lessons.delete(lesson)
    await this.audit.record({
      userId,
      eventType: 'lesson.deleted',
      metadata: { lesson_id: lessonId, module_id: lesson.moduleId },
    })
    return { message: 'Leçon supprimée.' }
  }

  async listVideos(
    lessonId: string,
    input: Omit<ListLessonVideosInput, 'lessonId'> = { page: 1, perPage: 20 },
  ) {
    const lesson = await this.lessons.findById(lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')

    const result = await this.lessonVideos.listByLessonId({
      lessonId,
      page: input.page,
      perPage: input.perPage,
      ...(input.search ? { search: input.search } : {}),
      ...(input.hasTitle === undefined ? {} : { hasTitle: input.hasTitle }),
    })
    return {
      videos: result.rows.map((video) => video.toLessonVideoJSON()),
      pagination: buildPaginationMeta(input.page, input.perPage, result.count),
    }
  }

  async showForUser(userId: string, role: UserRole, lessonId: string) {
    const { lesson, course } = await this.findLessonPath(lessonId)
    if (role !== 'admin' && !(role === 'teacher' && course.teacherId === userId)) {
      const enrollment = await this.enrollments.find(userId, course.id)
      if (!enrollment) throw new NotFoundError('Leçon introuvable.')
    }
    return lesson.toLessonJSON()
  }

  async removeVideo(userId: string, isAdmin: boolean, lessonId: string, videoId: string) {
    await this.verifyLessonAccess(userId, isAdmin, lessonId)

    const video = await this.lessonVideos.findById(videoId)
    if (!video || video.lessonId !== lessonId) {
      throw new NotFoundError('Vidéo introuvable.')
    }
    await this.lessonVideos.delete(video)
    await this.audit.record({
      userId,
      eventType: 'lesson_video.deleted',
      metadata: { lesson_id: lessonId, video_id: videoId },
    })
    return { message: 'Vidéo supprimée.' }
  }

  async updateVideo(
    userId: string,
    isAdmin: boolean,
    lessonId: string,
    videoId: string,
    input: UpdateLessonVideoRecord,
  ) {
    await this.verifyLessonAccess(userId, isAdmin, lessonId)
    const video = await this.lessonVideos.findById(videoId)
    if (!video || video.lessonId !== lessonId) {
      throw new NotFoundError('Vidéo introuvable.')
    }
    const updated = await this.lessonVideos.update(video, input)
    await this.audit.record({
      userId,
      eventType: 'lesson_video.updated',
      metadata: { lesson_id: lessonId, video_id: videoId, changed_fields: Object.keys(input) },
    })
    return updated.toLessonVideoJSON()
  }

  private async verifyLessonAccess(userId: string, isAdmin: boolean, lessonId: string) {
    const { lesson, module, course } = await this.findLessonPath(lessonId)

    if (!isAdmin && course.teacherId !== userId) {
      throw new ForbiddenError('Vous ne pouvez modifier que vos propres cours.')
    }

    return { lesson, module, course }
  }

  private async findLessonPath(lessonId: string) {
    const lesson = await this.lessons.findById(lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')

    const module = await this.modules.findById(lesson.moduleId)
    if (!module) throw new NotFoundError('Module introuvable.')

    const course = await this.courses.findById(module.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    return { lesson, module, course }
  }
}
