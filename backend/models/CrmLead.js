const { DataTypes } = require('sequelize')
const db = require('../db/conn')

const CrmLead = db.define('crmLead', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nome: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    telefone: {
        type: DataTypes.STRING(13),
        allowNull: false
    },
    email: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    etapa: {
        type: DataTypes.ENUM('NOVO', 'CONTATO', 'VISITA', 'NEGOCIACAO', 'CONCLUIDO', 'PERDIDO'),
        allowNull: false,
        defaultValue: 'NOVO'
    },
    origem: {
        type: DataTypes.ENUM('WHATSAPP', 'SITE', 'INDICACAO', 'REDES_SOCIAIS', 'OUTRO'),
        allowNull: false,
        defaultValue: 'OUTRO'
    },
    imovel_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'imoveis',
            key: 'id'
        }
    },
    proximo_contato: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    observacoes: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'crm_leads',
    createdAt: 'criado_em',
    updatedAt: 'atualizado_em',
    indexes: [
        { fields: ['etapa'] },
        { fields: ['proximo_contato'] }
    ]
})

module.exports = CrmLead
