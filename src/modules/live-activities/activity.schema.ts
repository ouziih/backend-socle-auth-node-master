import { z } from 'zod'

export const ACTIVITY_TYPES = ['single_choice', 'multiple_choice', 'true_false', 'poll', 'open_question'] as const
export const activityIdParamsSchema = z.object({ activityId: z.string().uuid() })
export const liveSessionIdParamsSchema = z.object({ liveSessionId: z.string().uuid() })
export const sessionIdParamsSchema = z.object({ sessionId: z.string().uuid() })
export const createLiveSessionSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  scheduled_at: z.string().datetime().nullable().optional(),
  guest_learners_enabled: z.boolean().default(true),
  max_participants: z.number().int().min(2).max(200).default(200),
})
export const publicSlugParamsSchema = z.object({ slug: z.string().min(32).max(48) })
export const visitorJoinSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(190),
})
export const visitorTokenSchema = z.object({ ticket: z.string().min(32).max(128) })
export const visitorWaitingSchema = z.object({ waiting_token: z.string().min(32).max(128) })
export const visitorPollParamsSchema = z.object({ participantId: z.string().uuid() })
export const participantActionParamsSchema = z.object({ sessionId: z.string().uuid(), participantId: z.string().uuid() })
export const decidePresentationSchema = z.object({ approved: z.boolean() })
export const decideAdmissionSchema = z.object({ admitted: z.boolean() })
export const presentationParamsSchema = z.object({ requestId: z.string().uuid() })
export const guestAccessQuerySchema = z.object({ guest_slug: z.string().min(32).max(48).optional() })
export const sessionIdQuerySchema = z.object({ session_id: z.string().uuid().optional(), guest_slug: z.string().min(32).max(48).optional() })
export const reactionSchema = z.object({ value: z.enum(['👍', '👏', '❤️', '😂', '😮', '🎉', '🙌', '💡', '🔥', '👀', '✅']) })
export const handRaiseSchema = z.object({ raised: z.boolean() })
export const muteTrackSchema = z.object({ track_sid: z.string().min(1).max(128), muted: z.boolean() })
export const createActivitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  question: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
  correct_answers: z.array(z.number().int().min(0)).default([]),
}).superRefine((value, context) => {
  if (new Set(value.correct_answers).size !== value.correct_answers.length) {
    context.addIssue({ code: 'custom', message: 'Une réponse correcte ne peut être répétée.', path: ['correct_answers'] })
  }
  if (['single_choice', 'multiple_choice', 'true_false', 'poll'].includes(value.type) && value.options.length < 2) {
    context.addIssue({ code: 'custom', message: 'Au moins deux choix sont requis.', path: ['options'] })
  }
  if (value.type === 'true_false' && value.options.length !== 2) {
    context.addIssue({ code: 'custom', message: 'Le vrai/faux doit avoir deux choix.', path: ['options'] })
  }
  if (['single_choice', 'multiple_choice', 'true_false'].includes(value.type) && value.correct_answers.length === 0) {
    context.addIssue({ code: 'custom', message: 'Une bonne réponse est requise.', path: ['correct_answers'] })
  }
  if (value.type === 'single_choice' && value.correct_answers.length !== 1) {
    context.addIssue({ code: 'custom', message: 'Une seule bonne réponse est autorisée.', path: ['correct_answers'] })
  }
  if (value.correct_answers.some((answer) => answer >= value.options.length)) {
    context.addIssue({ code: 'custom', message: 'Une réponse correcte ne correspond à aucun choix.', path: ['correct_answers'] })
  }
  if (['poll', 'open_question'].includes(value.type) && value.correct_answers.length > 0) {
    context.addIssue({ code: 'custom', message: 'Ce type d’activité ne possède pas de correction automatique.', path: ['correct_answers'] })
  }
})
export const submitActivityResponseSchema = z.object({
  answer: z.union([z.array(z.number().int().min(0)), z.string().trim().max(10000)]),
  guest_slug: z.string().min(32).max(48).optional(),
})
