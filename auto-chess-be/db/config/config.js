require('dotenv').config()

const config = {
    username: process.env.MYSQL_DB_USER,
    password: process.env.MYSQL_DB_PASSWORD,
    database: process.env.MYSQL_DB_DATABASE,
    host: process.env.MYSQL_SERVICE_HOST || process.env.MYSQL_DB_HOST,
    port: Number(process.env.MYSQL_DB_PORT || 3306),
    dialect: 'mysql',
    seederStorage: process.env.TRACK_SEEDS === 'yes' ? 'sequelize' : 'none',
    pool: {
        max: 50,
        min: 0,
        acquire: 30000,
        idle: 10000,
    },
}

module.exports = { development: config, production: config }
