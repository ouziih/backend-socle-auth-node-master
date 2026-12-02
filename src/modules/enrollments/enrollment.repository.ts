import { Op, type IncludeOptions, type WhereOptions } from 'sequelize'
import { buildDateRangeCondition, likePattern } from '../../utils/utils.js'
import { Course, type CourseStatus } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Enrollment } from './enrollment.model.js'

export interface ListCourseEnrollmentsInput {
  courseId: string
  page: number
  perPage: number
  search?: string
  userId?: string
  from?: Date
  to?: Date
}

export interface ListUserEnrollmentsInput {
  userId: string
  page: number
  perPage: number
  search?: string
  courseId?: string
  courseStatus?: CourseStatus
  from?: Date
  to?: Date
}

export interface ListAllEnrollmentsInput {
  page: number
  perPage: number
  search?: string
  courseId?: string
  userId?: string
  from?: Date
  to?: Date
}

export interface IEnrollmentRepository {
  find(userId: string, courseId: string): Promise<Enrollment | null>
  findById(id: string): Promise<Enrollment | null>
  create(userId: string, courseId: string): Promise<Enrollment>
  delete(enrollment: Enrollment): Promise<void>
  listByCourse(input: ListCourseEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }>
  listByUser(input: ListUserEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }>
  listAll(input: ListAllEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }>
}

export class EnrollmentRepository implements IEnrollmentRepository {
  find(userId: string, courseId: string): Promise<Enrollment | null> {
    return Enrollment.findOne({ where: { userId, courseId } })
  }

  findById(id: string): Promise<Enrollment | null> {
    return Enrollment.findByPk(id)
  }

  create(userId: string, courseId: string): Promise<Enrollment> {
    return Enrollment.create({ userId, courseId })
  }

  async delete(enrollment: Enrollment): Promise<void> {
    await enrollment.destroy()
  }

  listByCourse(input: ListCourseEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }> {
    const createdAt = buildDateRangeCondition(input.from, input.to)
    const where: WhereOptions = {
      courseId: input.courseId,
      ...(input.userId ? { userId: input.userId } : {}),
      ...(createdAt ? { createdAt } : {}),
    }

    const userInclude: IncludeOptions = {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email'],
      ...(input.search
        ? {
            where: {
              [Op.or]: [
                { name: { [Op.like]: likePattern(input.search) } },
                { email: { [Op.like]: likePattern(input.search) } },
              ],
            },
            required: true,
          }
        : { required: false }),
    }

    return Enrollment.findAndCountAll({
      where,
      include: [userInclude],
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
      distinct: true,
    })
  }

  listByUser(input: ListUserEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }> {
    const createdAt = buildDateRangeCondition(input.from, input.to)
    const where: WhereOptions = {
      userId: input.userId,
      ...(input.courseId ? { courseId: input.courseId } : {}),
      ...(createdAt ? { createdAt } : {}),
    }

    const courseWhere: WhereOptions = {
      ...(input.courseStatus ? { status: input.courseStatus } : {}),
      ...(input.search
        ? {
            [Op.or]: [
              { title: { [Op.like]: likePattern(input.search) } },
              { description: { [Op.like]: likePattern(input.search) } },
            ],
          }
        : {}),
    }
    const hasCourseFilter = Boolean(input.search || input.courseStatus)

    const courseInclude: IncludeOptions = {
      model: Course,
      as: 'course',
      attributes: ['id', 'title', 'status'],
      ...(hasCourseFilter ? { where: courseWhere, required: true } : { required: false }),
    }

    return Enrollment.findAndCountAll({
      where,
      include: [courseInclude],
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
      distinct: true,
    })
  }

  listAll(input: ListAllEnrollmentsInput): Promise<{ rows: Enrollment[]; count: number }> {
    const createdAt = buildDateRangeCondition(input.from, input.to)
    const searchPattern = input.search ? likePattern(input.search) : undefined
    const where: WhereOptions = {
      ...(input.courseId ? { courseId: input.courseId } : {}),
      ...(input.userId ? { userId: input.userId } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(searchPattern
        ? {
            [Op.or]: [
              { '$user.name$': { [Op.like]: searchPattern } },
              { '$user.email$': { [Op.like]: searchPattern } },
              { '$course.title$': { [Op.like]: searchPattern } },
              { '$course.description$': { [Op.like]: searchPattern } },
            ],
          }
        : {}),
    }
    const userInclude: IncludeOptions = {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email'],
    }
    const courseInclude: IncludeOptions = {
      model: Course,
      as: 'course',
      attributes: ['id', 'title', 'status'],
    }

    return Enrollment.findAndCountAll({
      where,
      include: [userInclude, courseInclude],
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
      distinct: true,
    })
  }
}
