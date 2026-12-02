import { Op, type WhereOptions } from 'sequelize'
import { likePattern } from '../../../utils/utils.js'
import { LessonVideo } from './lesson-video.model.js'

export interface CreateLessonVideoRecord {
  lessonId: string
  title?: string | null
  url: string
  order?: number
}

export type UpdateLessonVideoRecord = Partial<
  Pick<CreateLessonVideoRecord, 'title' | 'url' | 'order'>
>

export interface ListLessonVideosInput {
  lessonId: string
  page: number
  perPage: number
  search?: string
  hasTitle?: boolean
}

export interface ILessonVideoRepository {
  findById(id: string): Promise<LessonVideo | null>
  listByLessonId(input: ListLessonVideosInput): Promise<{ rows: LessonVideo[]; count: number }>
  create(data: CreateLessonVideoRecord): Promise<LessonVideo>
  bulkCreate(data: CreateLessonVideoRecord[]): Promise<LessonVideo[]>
  update(video: LessonVideo, data: UpdateLessonVideoRecord): Promise<LessonVideo>
  delete(video: LessonVideo): Promise<void>
}

export class LessonVideoRepository implements ILessonVideoRepository {
  findById(id: string): Promise<LessonVideo | null> {
    return LessonVideo.findByPk(id)
  }

  listByLessonId(input: ListLessonVideosInput): Promise<{ rows: LessonVideo[]; count: number }> {
    const where: WhereOptions = {
      lessonId: input.lessonId,
      ...(input.hasTitle === undefined
        ? {}
        : { title: input.hasTitle ? { [Op.ne]: null } : { [Op.is]: null } }),
      ...(input.search
        ? {
            [Op.or]: [
              { title: { [Op.like]: likePattern(input.search) } },
              { url: { [Op.like]: likePattern(input.search) } },
            ],
          }
        : {}),
    }

    return LessonVideo.findAndCountAll({
      where,
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [
        ['order', 'ASC'],
        ['createdAt', 'ASC'],
      ],
    })
  }

  create(data: CreateLessonVideoRecord): Promise<LessonVideo> {
    return LessonVideo.create({
      lessonId: data.lessonId,
      title: data.title ?? null,
      url: data.url,
      order: data.order ?? 0,
    })
  }

  bulkCreate(data: CreateLessonVideoRecord[]): Promise<LessonVideo[]> {
    return LessonVideo.bulkCreate(
      data.map((item) => ({
        lessonId: item.lessonId,
        title: item.title ?? null,
        url: item.url,
        order: item.order ?? 0,
      })),
    )
  }

  update(video: LessonVideo, data: UpdateLessonVideoRecord): Promise<LessonVideo> {
    return video.update(data)
  }

  async delete(video: LessonVideo): Promise<void> {
    await video.destroy()
  }
}
