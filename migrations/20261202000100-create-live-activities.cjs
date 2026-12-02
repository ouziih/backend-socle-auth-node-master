'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_sessions', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      teacher_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      title: { type: Sequelize.STRING(255), allowNull: false },
      scheduled_at: { type: Sequelize.DATE, allowNull: true },
      status: { type: Sequelize.ENUM('scheduled', 'live', 'ended', 'cancelled'), allowNull: false, defaultValue: 'scheduled' },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_sessions', ['teacher_id', 'status'], { name: 'live_sessions_teacher_status_idx' })

    await queryInterface.createTable('live_activities', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      type: { type: Sequelize.ENUM('single_choice', 'multiple_choice', 'true_false', 'poll', 'open_question'), allowNull: false },
      question: { type: Sequelize.TEXT, allowNull: false },
      options: { type: Sequelize.JSON, allowNull: false },
      correct_answers: { type: Sequelize.JSON, allowNull: false },
      status: { type: Sequelize.ENUM('pending', 'open', 'closed'), allowNull: false, defaultValue: 'pending' },
      revealed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_activities', ['live_session_id', 'created_at'], { name: 'live_activities_session_created_idx' })

    await queryInterface.createTable('live_activity_responses', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      activity_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_activities', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      answer: { type: Sequelize.JSON, allowNull: false },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_activity_responses', ['activity_id', 'user_id'], { unique: true, name: 'live_activity_responses_activity_user_uq' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_activity_responses')
    await queryInterface.dropTable('live_activities')
    await queryInterface.dropTable('live_sessions')
  },
}
