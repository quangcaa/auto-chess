'use strict'

module.exports = {
    up(queryInterface, Sequelize) {
        return queryInterface.changeColumn('reports', 'description', {
            type: Sequelize.TEXT, allowNull: false,
        })
    },
    async down(queryInterface, Sequelize) {
        const [rows] = await queryInterface.sequelize.query(
            'SELECT 1 FROM reports WHERE CHAR_LENGTH(description) > 255 LIMIT 1'
        )
        if (rows.length) throw new Error('Cannot shorten report descriptions without losing data')
        await queryInterface.changeColumn('reports', 'description', {
            type: Sequelize.STRING, allowNull: false,
        })
    },
}
