'use strict'

const { randomBytes } = require('node:crypto')

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('live_sessions', 'public_slug', { type: Sequelize.STRING(48), allowNull: true })
    await queryInterface.addColumn('live_sessions', 'guest_slug', { type: Sequelize.STRING(48), allowNull: true })
    await queryInterface.addColumn('live_sessions', 'guest_learners_enabled', { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true })
    await queryInterface.addColumn('live_sessions', 'max_participants', { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 200 })
    await queryInterface.addColumn('live_sessions', 'started_at', { type: Sequelize.DATE, allowNull: true })
    await queryInterface.addColumn('live_sessions', 'ended_at', { type: Sequelize.DATE, allowNull: true })

    const [sessions] = await queryInterface.sequelize.query('SELECT id FROM live_sessions')
    for (const session of sessions) {
      await queryInterface.sequelize.query(
        'UPDATE live_sessions SET public_slug = :publicSlug, guest_slug = :guestSlug WHERE id = :id',
        { replacements: { id: session.id, publicSlug: randomBytes(24).toString('base64url'), guestSlug: randomBytes(24).toString('base64url') } },
      )
    }
    await queryInterface.changeColumn('live_sessions', 'public_slug', { type: Sequelize.STRING(48), allowNull: false })
    await queryInterface.changeColumn('live_sessions', 'guest_slug', { type: Sequelize.STRING(48), allowNull: false })
    await queryInterface.addIndex('live_sessions', ['public_slug'], { unique: true, name: 'live_sessions_public_slug_uq' })
    await queryInterface.addIndex('live_sessions', ['guest_slug'], { unique: true, name: 'live_sessions_guest_slug_uq' })

    await queryInterface.createTable('live_participants', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      user_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      type: { type: Sequelize.ENUM('teacher', 'admin', 'member', 'guest', 'visitor'), allowNull: false },
      display_name: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(190), allowNull: true },
      identity: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      status: { type: Sequelize.ENUM('waiting', 'admitted', 'rejected', 'joined', 'left', 'removed'), allowNull: false, defaultValue: 'joined' },
      waiting_token_hash: { type: Sequelize.STRING(64), allowNull: true },
      waiting_token_expires_at: { type: Sequelize.DATE, allowNull: true },
      admission_ticket_hash: { type: Sequelize.STRING(64), allowNull: true },
      admission_ticket_expires_at: { type: Sequelize.DATE, allowNull: true },
      admission_ticket_used_at: { type: Sequelize.DATE, allowNull: true },
      api_token_hash: { type: Sequelize.STRING(64), allowNull: true },
      api_token_expires_at: { type: Sequelize.DATE, allowNull: true },
      screen_share_allowed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      joined_at: { type: Sequelize.DATE, allowNull: true },
      left_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_participants', ['live_session_id', 'user_id'], { name: 'live_participants_session_user_idx' })
    await queryInterface.addIndex('live_participants', ['live_session_id', 'status'], { name: 'live_participants_session_status_idx' })
    await queryInterface.addIndex('live_participants', ['waiting_token_hash'], { unique: true, name: 'live_participants_waiting_token_uq' })
    await queryInterface.addIndex('live_participants', ['admission_ticket_hash'], { unique: true, name: 'live_participants_admission_ticket_uq' })
    await queryInterface.addIndex('live_participants', ['api_token_hash'], { unique: true, name: 'live_participants_api_token_uq' })

    await queryInterface.createTable('live_screen_share_requests', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      participant_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_participants', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      status: { type: Sequelize.ENUM('pending', 'approved', 'rejected'), allowNull: false, defaultValue: 'pending' },
      decided_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_screen_share_requests', ['live_session_id', 'status'], { name: 'live_screen_share_requests_status_idx' })

    await queryInterface.createTable('live_engagement_events', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      participant_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'live_participants', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      event_type: { type: Sequelize.ENUM('reaction', 'hand_raise', 'hand_lower', 'share_requested', 'share_approved', 'share_rejected', 'participant_joined', 'participant_left'), allowNull: false },
      value: { type: Sequelize.STRING(80), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_engagement_events', ['live_session_id', 'created_at'], { name: 'live_engagement_session_created_idx' })

    await queryInterface.changeColumn('live_activity_responses', 'user_id', { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' })
    await queryInterface.addColumn('live_activity_responses', 'participant_id', {
      type: Sequelize.UUID, allowNull: true,
      references: { model: 'live_participants', key: 'id' },
      onUpdate: 'CASCADE', onDelete: 'CASCADE',
    })
    await queryInterface.addIndex('live_activity_responses', ['activity_id', 'participant_id'], { unique: true, name: 'live_activity_responses_participant_uq' })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('live_activity_responses', 'live_activity_responses_participant_uq')
    await queryInterface.removeColumn('live_activity_responses', 'participant_id')
    await queryInterface.changeColumn('live_activity_responses', 'user_id', { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' })
    await queryInterface.dropTable('live_engagement_events')
    await queryInterface.dropTable('live_screen_share_requests')
    await queryInterface.dropTable('live_participants')
    await queryInterface.removeIndex('live_sessions', 'live_sessions_public_slug_uq')
    await queryInterface.removeIndex('live_sessions', 'live_sessions_guest_slug_uq')
    await queryInterface.removeColumn('live_sessions', 'public_slug')
    await queryInterface.removeColumn('live_sessions', 'guest_slug')
    await queryInterface.removeColumn('live_sessions', 'guest_learners_enabled')
    await queryInterface.removeColumn('live_sessions', 'max_participants')
    await queryInterface.removeColumn('live_sessions', 'started_at')
    await queryInterface.removeColumn('live_sessions', 'ended_at')
  },
}
