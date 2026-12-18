'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    
    await queryInterface.addColumn(
      'AuthCheck',
      'background', 
      {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: '#dce7ff'
      }
    );

    await queryInterface.addColumn(
      'AuthCheck',
      'color', 
      {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: '#3c5caa'
      }
    );

    await queryInterface.addColumn(
        'AuthCheck',
        'lastseen',
        {
            type: Sequelize.DATE,
            allowNull: true
        }
    );

    await queryInterface.addColumn(
        'AuthCheck',
        'isOnline',
        {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false
        }
    );

    await queryInterface.addColumn(
        'AuthCheck',
        'avatar',
        {
            type: Sequelize.STRING,
            allowNull: false,
            defaultValue: "STAR"
        }
    );

    await queryInterface.addColumn(
        'AuthCheck',
        'group',
        {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false
        }
    );
  },

  async down (queryInterface, Sequelize) {

    await queryInterface.removeColumn(
      'AuthCheck',
      'background'
    );

    await queryInterface.removeColumn(
      'AuthCheck',
      'color'
    );

    await queryInterface.removeColumn(
      'AuthCheck',
      'lastseen'
    );

    await queryInterface.removeColumn(
      'AuthCheck',
      'isOnline'
    );

    await queryInterface.removeColumn(
      'AuthCheck',
      'avatar'
    );

    await queryInterface.removeColumn(
      'AuthCheck',
      'group'
    );

  }
};
