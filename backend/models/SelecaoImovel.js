const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const SelecaoImovel = db.define('selecaoImovel', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    selecao_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'selecoes',
            key: 'id'
        }
    },
    imovel_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'imoveis',
            key: 'id'
        }
    }
}, {
    timestamps: false,
    tableName: 'selecoes_imoveis'
})

module.exports = SelecaoImovel

