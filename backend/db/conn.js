require('dotenv').config({ quiet: true })

const { Sequelize } = require('sequelize')

const db = new Sequelize(
    process.env.DB_NAME || process.env.MYSQLDATABASE,
    process.env.DB_USER || process.env.MYSQLUSER,
    process.env.DB_PASSWORD || process.env.MYSQLPASSWORD,
    {
        host: process.env.DB_HOST || process.env.MYSQLHOST,
        dialect: 'mysql',
        port: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306,
        logging: process.env.NODE_ENV === 'production' ? false : console.log
    }
)

module.exports = db
