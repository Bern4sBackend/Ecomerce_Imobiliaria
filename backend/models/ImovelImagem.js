const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const ImovelImagem = db.define('imovelImagem', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    imovel_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'imoveis',
            key: 'id'
        }
    },
    url: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    ordem: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0
    }
}, {
    timestamps: false,
    tableName: 'imoveis_imagens',
    indexes: [
        {
            unique: true,
            fields: ['imovel_id', 'ordem']
        }
    ]
})

module.exports = ImovelImagem
