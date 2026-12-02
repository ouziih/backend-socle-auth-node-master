import { describe, expect, it } from 'vitest'
import {
  createLessonSchema,
  createLessonVideoSchema,
  lessonIdParamsSchema,
  lessonVideoIdParamsSchema,
  listLessonVideosSchema,
  moduleIdParamsSchema,
  updateLessonSchema,
} from './lesson.schema.js'
import { Lesson } from './lesson.model.js'

describe('Validation des leçons', () => {
  it('accepte une leçon valide', () => {
    const result = createLessonSchema.safeParse({
      title: 'Installation',
      content: 'Installer Node.js.',
      order: 1,
    })

    expect(result.success).toBe(true)
  })

  it('refuse une leçon sans titre', () => {
    const result = createLessonSchema.safeParse({
      content: 'Installer Node.js.',
    })

    expect(result.success).toBe(false)
  })

  it('refuse une leçon sans contenu', () => {
    const result = createLessonSchema.safeParse({ title: 'Installation' })

    expect(result.success).toBe(false)
  })

  it('refuse un ordre négatif', () => {
    const result = createLessonSchema.safeParse({
      title: 'Installation',
      content: 'Installer Node.js.',
      order: -1,
    })

    expect(result.success).toBe(false)
  })

  it('accepte la mise à jour du contenu texte d’une leçon', () => {
    const result = updateLessonSchema.safeParse({ content: '  Notes de cours.  ' })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.content).toBe('Notes de cours.')
  })

  it('n’expose pas le contenu protégé dans la projection publique du programme', () => {
    const lesson = Object.assign(Object.create(Lesson.prototype) as Lesson, {
      id: 'lesson-1',
      moduleId: 'module-1',
      title: 'Installation',
      content: 'Installer les outils requis.',
      order: 0,
      videos: [],
    })

    const outline = lesson.toLessonOutlineJSON()

    expect(outline.title).toBe('Installation')
    expect(outline).not.toHaveProperty('content')
    expect(lesson.toLessonJSON().content).toBe('Installer les outils requis.')
    expect(lesson.toLessonOutlineJSON(true).content).toBe('Installer les outils requis.')
  })

  it('refuse un moduleId qui n’est pas un UUID', () => {
    const result = moduleIdParamsSchema.safeParse({ moduleId: 'module-1' })

    expect(result.success).toBe(false)
  })

  it('accepte une leçon avec une liste de vidéos valides', () => {
    const result = createLessonSchema.safeParse({
      title: 'Installation',
      content: 'Installer Node.js.',
      videos: [
        {
          title: 'Intro vidéo',
          url: 'https://example.com/video1.mp4',
          order: 1,
        },
        {
          url: 'https://example.com/video2.mp4',
        },
      ],
    })

    expect(result.success).toBe(true)
  })

  it('refuse une leçon si une vidéo a une URL invalide', () => {
    const result = createLessonSchema.safeParse({
      title: 'Installation',
      content: 'Installer Node.js.',
      videos: [
        {
          url: 'not-a-valid-url',
        },
      ],
    })

    expect(result.success).toBe(false)
  })
})

describe('Validation des vidéos de leçon', () => {
  it('accepte une vidéo valide avec titre et ordre', () => {
    const result = createLessonVideoSchema.safeParse({
      title: 'Tutoriel',
      url: 'https://example.com/video.mp4',
      order: 0,
    })

    expect(result.success).toBe(true)
  })

  it('accepte une vidéo sans titre (optionnel)', () => {
    const result = createLessonVideoSchema.safeParse({
      url: 'https://example.com/video.mp4',
    })

    expect(result.success).toBe(true)
  })

  it('refuse une vidéo sans URL', () => {
    const result = createLessonVideoSchema.safeParse({
      title: 'Tutoriel',
    })

    expect(result.success).toBe(false)
  })

  it('refuse une vidéo avec URL non valide', () => {
    const result = createLessonVideoSchema.safeParse({
      url: 'invalide',
    })

    expect(result.success).toBe(false)
  })

  it('valide les paramètres d’ID de leçon et de vidéo', () => {
    const validLessonId = '123e4567-e89b-12d3-a456-426614174000'
    const validVideoId = '123e4567-e89b-12d3-a456-426614174001'

    expect(lessonIdParamsSchema.safeParse({ lessonId: validLessonId }).success).toBe(true)
    expect(lessonIdParamsSchema.safeParse({ lessonId: 'bad' }).success).toBe(false)

    expect(
      lessonVideoIdParamsSchema.safeParse({
        lessonId: validLessonId,
        videoId: validVideoId,
      }).success,
    ).toBe(true)
    expect(
      lessonVideoIdParamsSchema.safeParse({
        lessonId: validLessonId,
        videoId: 'bad',
      }).success,
    ).toBe(false)
  })

  it('valide les paramètres de recherche, filtre et pagination des vidéos', () => {
    const defaults = listLessonVideosSchema.safeParse({})
    expect(defaults.success).toBe(true)
    if (defaults.success) {
      expect(defaults.data).toEqual({ page: 1, per_page: 20 })
    }

    const filtered = listLessonVideosSchema.safeParse({
      page: '2',
      per_page: '15',
      search: ' intro ',
      has_title: 'false',
    })
    expect(filtered.success).toBe(true)
    if (filtered.success) {
      expect(filtered.data).toEqual({
        page: 2,
        per_page: 15,
        search: 'intro',
        has_title: false,
      })
    }
  })
})
