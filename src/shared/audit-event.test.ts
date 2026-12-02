import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { IAuthAuditRepository } from '../modules/auth/auth-audit.repository.js'
import { AuditEventRecorder } from './audit-event.js'

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }))
vi.mock('../config/logger.js', () => ({ logger: { warn } }))

describe('AuditEventRecorder', () => {
  beforeEach(() => {
    warn.mockClear()
  })

  it('ne fait pas échouer une action métier si la persistance du journal est indisponible', async () => {
    const audit = {
      create: vi.fn().mockRejectedValue(new Error('database unavailable')),
    } as unknown as Pick<IAuthAuditRepository, 'create'>
    const recorder = new AuditEventRecorder(audit)

    await expect(
      recorder.record({ userId: 'actor-1', eventType: 'course.updated' }),
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'course.updated', userId: 'actor-1' }),
      'Impossible d’écrire l’événement d’audit.',
    )
  })
})
