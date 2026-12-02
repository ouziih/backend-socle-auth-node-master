import { afterEach, describe, expect, it, vi } from 'vitest'
import { Course } from './course.model.js'
import { CourseRepository } from './course.repository.js'
import { User } from '../users/user.model.js'

describe('CourseRepository', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('charge le nom public de l’enseignant pour les cours publiés', async () => {
    const findAndCountAll = vi
      .spyOn(Course, 'findAndCountAll')
      .mockResolvedValue({ rows: [], count: [] })

    await new CourseRepository().listPublished(6, 0)

    expect(findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.arrayContaining([
          expect.objectContaining({
            model: User,
            as: 'teacher',
            attributes: ['id', 'name'],
          }),
        ]),
      }),
    )
  })

  it('applique la recherche et les filtres sur les cours publiés', async () => {
    const findAndCountAll = vi
      .spyOn(Course, 'findAndCountAll')
      .mockResolvedValue({ rows: [], count: [] })

    await new CourseRepository().listPublished(10, 0, {
      search: 'Node',
      teacherId: 'teacher-1',
      hasImage: true,
    })

    expect(findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 10,
        offset: 0,
        where: expect.objectContaining({
          status: 'PUBLISHED',
          teacherId: 'teacher-1',
        }),
      }),
    )
  })
})
