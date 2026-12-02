'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('courses')
    if (!table.deleted_at) {
      await queryInterface.addColumn('courses', 'deleted_at', {
        type: Sequelize.DATE,
        allowNull: true,
      })
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('courses')
    if (table.deleted_at) {
      await queryInterface.removeColumn('courses', 'deleted_at')
    }
  },
}

