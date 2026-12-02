const CrmLead = require('../models/CrmLead')
const Imovel = require('../models/Imovel')
const { CAMPOS_CRM, montarDadosLead } = require('../utils/crm-validacoes')

const incluirImovel = {
    model: Imovel,
    as: 'imovelInteresse',
    attributes: ['id', 'titulo', 'status'],
    required: false
}

async function consultarLead(id) {
    return CrmLead.findByPk(id, { include: [incluirImovel] })
}

async function validarImovel(imovelId) {
    if (!imovelId) return true
    return Boolean(await Imovel.findByPk(imovelId, { attributes: ['id'] }))
}

const listar = async (req, res) => {
    try {
        const dados = await CrmLead.findAll({
            include: [incluirImovel],
            order: [['atualizado_em', 'DESC']]
        })

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar contatos do CRM!', err)
        res.status(500).json({ message: 'Erro ao listar contatos do CRM.' })
    }
}

const cadastrar = async (req, res) => {
    const resultado = montarDadosLead(req.body || {}, { exigirObrigatorios: true })
    if (resultado.erro) return res.status(400).json({ message: resultado.erro })

    try {
        if (!(await validarImovel(resultado.dados.imovel_id))) {
            return res.status(404).json({ message: 'Imóvel de interesse não encontrado.' })
        }

        const lead = await CrmLead.create(resultado.dados)
        const dados = await consultarLead(lead.id)
        res.status(201).json({ message: 'Contato adicionado ao CRM.', dados })
    } catch (err) {
        console.error('Erro ao cadastrar contato no CRM!', err)
        res.status(500).json({ message: 'Erro ao cadastrar contato no CRM.' })
    }
}

const atualizar = async (req, res) => {
    const valores = req.body || {}
    const possuiCampo = CAMPOS_CRM.some((campo) => Object.prototype.hasOwnProperty.call(valores, campo))

    if (!possuiCampo) {
        return res.status(400).json({ message: 'Informe ao menos um campo para atualizar.' })
    }

    const resultado = montarDadosLead(valores)
    if (resultado.erro) return res.status(400).json({ message: resultado.erro })

    try {
        const lead = await CrmLead.findByPk(req.params.id)
        if (!lead) return res.status(404).json({ message: 'Contato do CRM não encontrado.' })

        if (Object.prototype.hasOwnProperty.call(resultado.dados, 'imovel_id') &&
            !(await validarImovel(resultado.dados.imovel_id))) {
            return res.status(404).json({ message: 'Imóvel de interesse não encontrado.' })
        }

        await lead.update(resultado.dados)
        const dados = await consultarLead(lead.id)
        res.status(200).json({ message: 'Contato atualizado com sucesso.', dados })
    } catch (err) {
        console.error('Erro ao atualizar contato do CRM!', err)
        res.status(500).json({ message: 'Erro ao atualizar contato do CRM.' })
    }
}

const apagar = async (req, res) => {
    try {
        const lead = await CrmLead.findByPk(req.params.id)
        if (!lead) return res.status(404).json({ message: 'Contato do CRM não encontrado.' })

        await lead.destroy()
        res.status(200).json({ message: 'Contato removido do CRM.' })
    } catch (err) {
        console.error('Erro ao excluir contato do CRM!', err)
        res.status(500).json({ message: 'Erro ao excluir contato do CRM.' })
    }
}

module.exports = {
    listar,
    cadastrar,
    atualizar,
    apagar
}
