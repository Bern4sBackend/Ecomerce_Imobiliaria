const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const Selecao = db.define('selecao', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    codigo: {
        type: DataTypes.STRING(20),
        unique: true,
        allowNull: false
    },
    corretor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'corretores',
            key: 'id'
        }
    },
    criado_em: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    timestamps: false,
    tableName: 'selecoes'
})

module.exports = Selecao

