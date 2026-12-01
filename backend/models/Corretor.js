const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const Corretor = db.define('corretor', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    usuario_id: {
        type: DataTypes.INTEGER,
        unique: true,
        allowNull: false,
        references: {
            model: 'usuarios',
            key: 'id'
        }
    },
    creci: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    whatsapp: {
        type: DataTypes.STRING(20),
        allowNull: false
    }
}, {
    timestamps: false,
    tableName: 'corretores'
})

module.exports = Corretor
