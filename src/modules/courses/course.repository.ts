import { Op, type WhereOptions } from 'sequelize'
import { Course, type CourseStatus } from './course.model.js'
import { User } from '../users/user.model.js'
import { CourseModule } from './module/module.model.js'
import { Lesson } from './lesson/lesson.model.js'
import { LessonVideo } from './lesson/lesson-video.model.js'
import { likePattern } from '../../utils/utils.js'

export interface CreateCourseRecord {
  teacherId: string
  title: string
  description: string | null
  image?: string | null
}

export interface UpdateCourseRecord {
  title?: string
  description?: string | null
  image?: string | null
}

export interface ListPublishedCoursesFilters {
  search?: string
  teacherId?: string
  hasImage?: boolean
}

export interface ListCoursesFilters extends ListPublishedCoursesFilters {
  status?: CourseStatus
}

export interface ICourseRepository {
  listPublished(
    limit: number,
    offset: number,
    filters?: ListPublishedCoursesFilters,
  ): Promise<{ rows: Course[]; count: number }>
  listAvailable(
    limit: number,
    offset: number,
    filters: ListCoursesFilters,
  ): Promise<{ rows: Course[]; count: number }>
  findById(id: string, includeCurriculum?: boolean): Promise<Course | null>
  create(data: CreateCourseRecord): Promise<Course>
  update(course: Course, data: UpdateCourseRecord): Promise<Course>
  updateStatus(course: Course, status: CourseStatus): Promise<Course>
  delete(course: Course): Promise<void>
}

export class CourseRepository implements ICourseRepository {
  listPublished(
    limit: number,
    offset: number,
    filters: ListPublishedCoursesFilters = {},
  ): Promise<{ rows: Course[]; count: number }> {
    return this.listAvailable(limit, offset, { ...filters, status: 'PUBLISHED' })
  }

  listAvailable(
    limit: number,
    offset: number,
    filters: ListCoursesFilters,
  ): Promise<{ rows: Course[]; count: number }> {
    const where: WhereOptions = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
      ...(filters.hasImage === undefined
        ? {}
        : { image: filters.hasImage ? { [Op.ne]: null } : { [Op.is]: null } }),
      ...(filters.search
        ? {
            [Op.or]: [
              { title: { [Op.like]: likePattern(filters.search) } },
              { description: { [Op.like]: likePattern(filters.search) } },
            ],
          }
        : {}),
    }

    return Course.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }],
    })
  }

  findById(id: string, includeCurriculum = false): Promise<Course | null> {
    return Course.findByPk(id, {
      include: [
        { model: User, as: 'teacher', attributes: ['id', 'name'] },
        ...(includeCurriculum
          ? [
              {
                model: CourseModule,
                as: 'modules',
                include: [
                  {
                    model: Lesson,
                    as: 'lessons',
                    include: [{ model: LessonVideo, as: 'videos' }],
                  },
                ],
              },
            ]
          : []),
      ],
      ...(includeCurriculum
        ? {
            order: [
              [{ model: CourseModule, as: 'modules' }, 'order', 'ASC'],
              [
                { model: CourseModule, as: 'modules' },
                { model: Lesson, as: 'lessons' },
                'order',
                'ASC',
              ],
              [
                { model: CourseModule, as: 'modules' },
                { model: Lesson, as: 'lessons' },
                { model: LessonVideo, as: 'videos' },
                'order',
                'ASC',
              ],
            ],
          }
        : {}),
    })
  }

  create(data: CreateCourseRecord): Promise<Course> {
    return Course.create(data)
  }

  update(course: Course, data: UpdateCourseRecord): Promise<Course> {
    return course.update(data)
  }

  updateStatus(course: Course, status: CourseStatus): Promise<Course> {
    return course.update({ status })
  }

  async delete(course: Course): Promise<void> {
    await course.destroy()
  }
}
