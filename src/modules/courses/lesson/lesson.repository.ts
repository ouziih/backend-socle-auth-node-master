import { Lesson } from './lesson.model.js'

export interface CreateLessonRecord {
  moduleId: string
  title: string
  content: string
  order: number
}

export interface ILessonRepository {
  findById(id: string): Promise<Lesson | null>
  create(data: CreateLessonRecord): Promise<Lesson>
  update(lesson: Lesson, data: Partial<Pick<CreateLessonRecord, 'title' | 'content' | 'order'>>): Promise<Lesson>
  delete(lesson: Lesson): Promise<void>
}

export class LessonRepository implements ILessonRepository {
  findById(id: string): Promise<Lesson | null> {
    return Lesson.findByPk(id)
  }

  create(data: CreateLessonRecord): Promise<Lesson> {
    return Lesson.create(data)
  }

  update(
    lesson: Lesson,
    data: Partial<Pick<CreateLessonRecord, 'title' | 'content' | 'order'>>,
  ): Promise<Lesson> {
    return lesson.update(data)
  }

  async delete(lesson: Lesson): Promise<void> {
    await lesson.destroy()
  }
}
