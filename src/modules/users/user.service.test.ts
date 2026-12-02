import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  InMemoryAuditRepository,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
} from '../../tests/fakes/auth-fakes.js'
import { UserService } from './user.service.js'

describe('UserService administrateur', () => {
  let users: InMemoryUserRepository
  let sessions: InMemoryRefreshTokenRepository
  let audit: InMemoryAuditRepository
  let service: UserService

  beforeEach(() => {
    users = new InMemoryUserRepository()
    sessions = new InMemoryRefreshTokenRepository()
    audit = new InMemoryAuditRepository()
    service = new UserService(users, sessions, audit)
  })

  async function createAdmin(email: string) {
    return users.create({
      name: email,
      email,
      passwordHash: 'hash',
      role: 'admin',
      isActive: true,
      emailVerifiedAt: new Date(),
    })
  }

  it('protège le dernier administrateur actif', async () => {
    const admin = await createAdmin('admin@example.com')
    await expect(service.updateRole(admin.id, admin.id, 'learner')).rejects.toMatchObject({
      status: 403,
    })
    await expect(service.updateActive('autre-id', admin.id, false)).rejects.toMatchObject({
      status: 403,
    })
  })

  it('autorise la rétrogradation lorsqu’un autre admin actif existe', async () => {
    const actor = await createAdmin('admin1@example.com')
    const target = await createAdmin('admin2@example.com')
    const result = await service.updateRole(actor.id, target.id, 'teacher')
    expect(result.role).toBe('teacher')
    expect(audit.events.at(-1)?.eventType).toBe('auth.role.changed')
  })

  it('révoque les sessions du compte promu sans déconnecter l’administrateur', async () => {
    const actor = await createAdmin('admin@example.com')
    const target = await users.create({
      name: 'Awa',
      email: 'awa@example.com',
      passwordHash: 'hash',
      role: 'learner',
    })
    const expiresAt = new Date(Date.now() + 60_000)
    await sessions.create({
      userId: actor.id,
      sessionId: 'admin-session',
      tokenHash: 'admin-refresh-hash',
      jwtId: 'admin-jti',
      expiresAt,
    })
    await sessions.create({
      userId: target.id,
      sessionId: 'learner-session',
      tokenHash: 'learner-refresh-hash',
      jwtId: 'learner-jti',
      expiresAt,
    })

    await service.updateRole(actor.id, target.id, 'teacher')

    expect(await sessions.hasActiveSession(actor.id, 'admin-session')).toBe(true)
    expect(await sessions.hasActiveSession(target.id, 'learner-session')).toBe(false)
  })

  it('journalise l’administrateur qui crée un compte', async () => {
    const actor = await createAdmin('actor@example.com')

    await service.create(actor.id, {
      name: 'Professeur Awa',
      email: 'awa@example.com',
      password: 'Password123!',
      role: 'teacher',
      is_active: true,
      email_verified: true,
    })

    expect(audit.events.at(-1)).toMatchObject({
      eventType: 'auth.user.admin_created',
      metadata: { actor_id: actor.id, role: 'teacher' },
    })
  })

  it('ne transforme pas une mutation réussie en erreur si l’audit est indisponible', async () => {
    const actor = await createAdmin('admin1@example.com')
    const target = await createAdmin('admin2@example.com')
    vi.spyOn(audit, 'create').mockRejectedValueOnce(new Error('audit unavailable'))

    await expect(service.updateRole(actor.id, target.id, 'teacher')).resolves.toMatchObject({
      role: 'teacher',
    })
  })

  it('empêche un administrateur de désactiver son propre compte', async () => {
    const admin = await createAdmin('admin@example.com')
    await expect(service.updateActive(admin.id, admin.id, false)).rejects.toMatchObject({
      status: 403,
    })
  })

  it('révoque les sessions d’un utilisateur et invalide ses access tokens', async () => {
    const actor = await createAdmin('admin@example.com')
    const target = await users.create({
      name: 'Awa',
      email: 'awa@example.com',
      passwordHash: 'hash',
      role: 'learner',
    })
    const beforeVersion = target.authVersion

    await service.revokeSessions(actor.id, target.id)

    expect((await users.findById(target.id))?.authVersion).toBe(beforeVersion + 1)
    expect(audit.events.at(-1)?.eventType).toBe('auth.sessions.admin_revoked')
  })

  it('liste, recherche, filtre et pagine les événements de sécurité d’un utilisateur', async () => {
    const target = await users.create({
      name: 'Awa',
      email: 'awa@example.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    await audit.create({
      userId: target.id,
      eventType: 'auth.login.success',
      status: 'success',
      ipAddress: '192.168.1.10',
      userAgent: 'Chrome/130',
    })
    await audit.create({
      userId: target.id,
      eventType: 'auth.login.failed',
      status: 'failure',
      ipAddress: '10.0.0.5',
      userAgent: 'curl/8.0',
    })
    await audit.create({
      userId: target.id,
      eventType: 'auth.password.changed',
      status: 'success',
      ipAddress: '192.168.1.10',
      userAgent: 'Chrome/130',
    })

    const all = await service.securityEvents(target.id, { page: 1, perPage: 2 })
    expect(all.events).toHaveLength(2)
    expect(all.pagination).toEqual({
      page: 1,
      per_page: 2,
      total: 3,
      total_pages: 2,
    })

    const failures = await service.securityEvents(target.id, {
      page: 1,
      perPage: 20,
      status: 'failure',
    })
    expect(failures.events).toHaveLength(1)
    expect(failures.events[0]?.type).toBe('auth.login.failed')

    const searched = await service.securityEvents(target.id, {
      page: 1,
      perPage: 20,
      search: 'Chrome',
      eventType: 'auth.password.changed',
    })
    expect(searched.events).toHaveLength(1)
    expect(searched.events[0]?.type).toBe('auth.password.changed')
  })
})
