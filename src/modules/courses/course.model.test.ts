import { describe, expect, it } from 'vitest'
import { Course } from './course.model.js'
import { Lesson } from './lesson/lesson.model.js'

describe('Course.toCourseJSON', () => {
  it('inclut le nom public de l’enseignant sans exposer ses autres données', () => {
    const course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
      teacher: {
        id: 'teacher-1',
        name: 'Awa Ndiaye',
        email: 'awa@example.com',
      },
      title: 'Cours de dessin',
      description: null,
      image: null,
      status: 'PUBLISHED',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    }) as Course

    expect(course.toCourseJSON().teacher).toEqual({
      id: 'teacher-1',
      name: 'Awa Ndiaye',
    })
  })

  it('inclut le contenu des leçons seulement si le sérialiseur le demande', () => {
    const lesson = Object.assign(Object.create(Lesson.prototype), {
      id: 'lesson-1',
      moduleId: 'module-1',
      title: 'Installation',
      content: 'Installer les outils requis.',
      order: 0,
      videos: [],
    }) as Lesson
    const course = Object.assign(Object.create(Course.prototype), {
      id: 'course-1',
      teacherId: 'teacher-1',
      title: 'Cours de programmation',
      description: null,
      image: null,
      status: 'PUBLISHED',
      modules: [
        {
          toModuleJSON: () => ({ id: 'module-1' }),
          lessons: [lesson],
        },
      ],
    }) as Course

    expect(course.toCourseJSON().modules?.[0]?.lessons?.[0]).not.toHaveProperty('content')
    expect(course.toCourseJSON(true).modules?.[0]?.lessons?.[0]).toMatchObject({
      content: 'Installer les outils requis.',
    })
  })
})
