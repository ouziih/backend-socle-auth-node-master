import { Op } from 'sequelize'
import { LessonProgress } from './lesson-progress.model.js'

export interface ILessonProgressRepository {
  find(userId: string, lessonId: string): Promise<LessonProgress | null>
  listForLessons(lessonIds: string[], userIds?: string[]): Promise<LessonProgress[]>
  create(userId: string, lessonId: string, isCompleted: boolean): Promise<LessonProgress>
  update(progress: LessonProgress, isCompleted: boolean): Promise<LessonProgress>
}

export class LessonProgressRepository implements ILessonProgressRepository {
  find(userId: string, lessonId: string): Promise<LessonProgress | null> {
    return LessonProgress.findOne({ where: { userId, lessonId } })
  }

  listForLessons(lessonIds: string[], userIds?: string[]): Promise<LessonProgress[]> {
    if (lessonIds.length === 0 || userIds?.length === 0) return Promise.resolve([])
    return LessonProgress.findAll({
      where: {
        lessonId: { [Op.in]: lessonIds },
        ...(userIds ? { userId: { [Op.in]: userIds } } : {}),
      },
      order: [['updatedAt', 'DESC']],
    })
  }

  create(userId: string, lessonId: string, isCompleted: boolean): Promise<LessonProgress> {
    return LessonProgress.create({
      userId,
      lessonId,
      isCompleted,
      completedAt: isCompleted ? new Date() : null,
    })
  }

  update(progress: LessonProgress, isCompleted: boolean): Promise<LessonProgress> {
    return progress.update({
      isCompleted,
      completedAt: isCompleted ? new Date() : null,
    })
  }
}
