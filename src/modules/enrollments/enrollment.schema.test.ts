import { describe, expect, it } from 'vitest'
import {
  courseEnrollmentParamsSchema,
  enrollLearnerSchema,
  lessonProgressParamsSchema,
  listCourseEnrollmentsSchema,
  listAllEnrollmentsSchema,
  listMyEnrollmentsSchema,
  updateProgressSchema,
} from './enrollment.schema.js'

const validCourseId = '123e4567-e89b-12d3-a456-426614174000'
const validEnrollmentId = '123e4567-e89b-12d3-a456-426614174001'
const validLessonId = '123e4567-e89b-12d3-a456-426614174002'

describe('Validation des inscriptions', () => {
  it('accepte un courseId valide', () => {
    const result = courseEnrollmentParamsSchema.safeParse({ courseId: validCourseId })

    expect(result.success).toBe(true)
  })

  it('refuse un courseId invalide', () => {
    const result = courseEnrollmentParamsSchema.safeParse({ courseId: 'course-1' })

    expect(result.success).toBe(false)
  })

  it('accepte l’identifiant d’un apprenant', () => {
    const result = enrollLearnerSchema.safeParse({ userId: validCourseId })

    expect(result.success).toBe(true)
  })

  it('refuse un identifiant d’apprenant invalide', () => {
    const result = enrollLearnerSchema.safeParse({ userId: 'learner-1' })

    expect(result.success).toBe(false)
  })
})

describe('Validation de la progression', () => {
  it('accepte des paramètres de progression valides', () => {
    const result = lessonProgressParamsSchema.safeParse({
      enrollmentId: validEnrollmentId,
      lessonId: validLessonId,
    })

    expect(result.success).toBe(true)
  })

  it('accepte une progression terminée ou non terminée', () => {
    expect(updateProgressSchema.safeParse({ isCompleted: true }).success).toBe(true)
    expect(updateProgressSchema.safeParse({ isCompleted: false }).success).toBe(true)
  })

  it('refuse une progression sans statut', () => {
    const result = updateProgressSchema.safeParse({})

    expect(result.success).toBe(false)
  })
})

describe('Validation des listes d’inscriptions', () => {
  it('valide les filtres, recherche et pagination des inscriptions d’un cours', () => {
    const result = listCourseEnrollmentsSchema.safeParse({
      page: '2',
      per_page: '10',
      search: 'awa',
      user_id: validCourseId,
      from: '2026-11-01T00:00:00Z',
      to: '2026-11-30T23:59:59Z',
    })

    expect(result.success).toBe(true)
  })

  it('refuse une plage de dates inversée sur les inscriptions', () => {
    const result = listMyEnrollmentsSchema.safeParse({
      from: '2026-12-01T00:00:00Z',
      to: '2026-11-01T00:00:00Z',
    })

    expect(result.success).toBe(false)
  })

  it('valide le filtre de statut de cours sur mes inscriptions', () => {
    const result = listMyEnrollmentsSchema.safeParse({
      course_status: 'PUBLISHED',
      search: 'Node',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toMatchObject({
        page: 1,
        per_page: 20,
        course_status: 'PUBLISHED',
        search: 'Node',
      })
    }
  })

  it('valide les filtres de la liste globale admin', () => {
    const result = listAllEnrollmentsSchema.safeParse({
      page: '2',
      per_page: '10',
      course_id: validCourseId,
      user_id: validCourseId,
    })

    expect(result.success).toBe(true)
  })
})
