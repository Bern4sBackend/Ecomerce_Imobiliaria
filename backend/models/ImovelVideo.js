const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const ImovelVideo = db.define('imovelVideo', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    imovel_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: {
            model: 'imoveis',
            key: 'id'
        }
    },
    url: {
        type: DataTypes.STRING(500),
        allowNull: false
    }
}, {
    timestamps: false,
    tableName: 'imoveis_videos'
})

module.exports = ImovelVideo
