'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lesson_videos', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      lesson_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'lessons', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      title: { type: Sequelize.STRING(255), allowNull: true },
      url: { type: Sequelize.STRING(500), allowNull: false },
      order: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('lesson_videos', ['lesson_id', 'order'], {
      name: 'lesson_videos_lesson_order_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('lesson_videos')
  },
}
