'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'image', {
      type: Sequelize.STRING(500),
      allowNull: true,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('courses', 'image')
  },
}
