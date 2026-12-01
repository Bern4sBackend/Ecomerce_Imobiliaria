const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const Imovel = db.define('imovel', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    titulo: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    descricao: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    valor: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
    },
    quartos: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    banheiros: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    area_m2: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    cep: {
        type: DataTypes.STRING(8),
        allowNull: false
    },
    rua: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    bairro: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    cidade: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('DISPONIVEL', 'RESERVADO', 'VENDIDO'),
        allowNull: false,
        defaultValue: 'DISPONIVEL'
    },
    categoria_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'categorias',
            key: 'id'
        }
    },
    corretor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'corretores',
            key: 'id'
        }
    },
    imagem_url: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    destaque: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
}, {
    timestamps: false,
    tableName: 'imoveis'
})

module.exports = Imovel

