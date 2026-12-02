const conn = require('../db/conn')
const Usuario = require('../models/Usuario')
const Corretor = require('../models/Corretor')
const Imovel = require('../models/Imovel')
const Selecao = require('../models/Selecao')
const { normalizarTelefoneBrasil } = require('../utils/validacoes')

function usuarioIdValido(usuarioId) {
    return Number.isInteger(Number(usuarioId)) && Number(usuarioId) > 0
}

const cadastrar = async (req, res) => {
    const valores = req.body || {}

    if (!usuarioIdValido(valores.usuario_id) ||
        !valores.creci || !String(valores.creci).trim() ||
        !valores.whatsapp || !String(valores.whatsapp).trim()) {
        return res.status(400).json({ message: 'Campos obrigatórios inválidos!' })
    }

    const usuarioId = Number(valores.usuario_id)
    const creci = String(valores.creci).trim().toUpperCase()
    const whatsapp = normalizarTelefoneBrasil(valores.whatsapp)

    if (creci.length > 30) {
        return res.status(400).json({ message: 'CRECI deve possuir no maximo 30 caracteres!' })
    }

    if (!whatsapp) {
        return res.status(400).json({ message: 'WhatsApp inválido!' })
    }

    try {
        const usuario = await Usuario.findByPk(usuarioId)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const perfilCadastrado = await Corretor.findOne({ where: { usuario_id: usuarioId } })

        if (perfilCadastrado) {
            return res.status(409).json({ message: 'Usuário já possui perfil de corretor!' })
        }

        const creciCadastrado = await Corretor.findOne({ where: { creci: creci } })

        if (creciCadastrado) {
            return res.status(409).json({ message: 'CRECI já cadastrado!' })
        }

        const dados = await conn.transaction(async (transaction) => {
            const novoCorretor = await Corretor.create({
                usuario_id: usuarioId,
                creci: creci,
                whatsapp: whatsapp
            }, { transaction: transaction })

            if (usuario.tipo !== 'ADMIN' && usuario.tipo !== 'CORRETOR') {
                await usuario.update({ tipo: 'CORRETOR' }, { transaction: transaction })
            }

            return novoCorretor
        })

        res.status(201).json({ message: 'Corretor cadastrado com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao cadastrar corretor!', err)
        res.status(500).json({ message: 'Erro ao cadastrar corretor!' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Corretor.findAll({
            include: [{
                model: Usuario,
                as: 'usuarioCorretor',
                attributes: ['id', 'nome', 'email', 'tipo']
            }],
            order: [['id', 'ASC']]
        })
        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar corretores!', err)
        res.status(500).json({ message: 'Erro ao listar corretores!' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await Corretor.findByPk(id, {
            include: [{
                model: Usuario,
                as: 'usuarioCorretor',
                attributes: ['id', 'nome', 'email', 'tipo']
            }]
        })

        if (!dados) {
            return res.status(404).json({ message: 'Corretor não encontrado!' })
        }

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar corretor!', err)
        res.status(500).json({ message: 'Erro ao consultar corretor!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}

    if (!usuarioIdValido(valores.usuario_id) ||
        !valores.creci || !String(valores.creci).trim() ||
        !valores.whatsapp || !String(valores.whatsapp).trim()) {
        return res.status(400).json({ message: 'Todos os campos são obrigatórios no PUT!' })
    }

    const usuarioId = Number(valores.usuario_id)
    const creci = String(valores.creci).trim().toUpperCase()
    const whatsapp = normalizarTelefoneBrasil(valores.whatsapp)

    if (creci.length > 30) {
        return res.status(400).json({ message: 'CRECI deve possuir no maximo 30 caracteres!' })
    }

    if (!whatsapp) {
        return res.status(400).json({ message: 'WhatsApp inválido!' })
    }

    try {
        let dados = await Corretor.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Corretor não encontrado!' })
        }

        const usuario = await Usuario.findByPk(usuarioId)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const perfilCadastrado = await Corretor.findOne({ where: { usuario_id: usuarioId } })

        if (perfilCadastrado && Number(perfilCadastrado.id) !== Number(id)) {
            return res.status(409).json({ message: 'Usuário já possui perfil de corretor!' })
        }

        const creciCadastrado = await Corretor.findOne({ where: { creci: creci } })

        if (creciCadastrado && Number(creciCadastrado.id) !== Number(id)) {
            return res.status(409).json({ message: 'CRECI já cadastrado!' })
        }

        const usuarioAnterior = await Usuario.findByPk(dados.usuario_id)

        await conn.transaction(async (transaction) => {
            await dados.update({
                usuario_id: usuarioId,
                creci: creci,
                whatsapp: whatsapp
            }, { transaction: transaction })

            if (usuarioAnterior && Number(usuarioAnterior.id) !== usuarioId &&
                usuarioAnterior.tipo === 'CORRETOR') {
                await usuarioAnterior.update({ tipo: 'CLIENTE' }, { transaction: transaction })
            }

            if (usuario.tipo !== 'ADMIN' && usuario.tipo !== 'CORRETOR') {
                await usuario.update({ tipo: 'CORRETOR' }, { transaction: transaction })
            }
        })

        dados = await Corretor.findByPk(id)
        res.status(200).json({ message: 'Corretor atualizado com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar corretor!', err)
        res.status(500).json({ message: 'Erro ao atualizar corretor!' })
    }
}

const atualizarParcial = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}
    const camposPermitidos = ['usuario_id', 'creci', 'whatsapp']
    const possuiCampoPermitido = camposPermitidos.some((campo) => {
        return Object.prototype.hasOwnProperty.call(valores, campo)
    })

    if (!possuiCampoPermitido) {
        return res.status(400).json({ message: 'Informe ao menos um campo para atualizar!' })
    }

    if ((Object.prototype.hasOwnProperty.call(valores, 'creci') &&
        (!valores.creci || !String(valores.creci).trim())) ||
        (Object.prototype.hasOwnProperty.call(valores, 'whatsapp') &&
        (!valores.whatsapp || !String(valores.whatsapp).trim()))) {
        return res.status(400).json({ message: 'Campos informados são inválidos!' })
    }

    try {
        let dados = await Corretor.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Corretor não encontrado!' })
        }

        const usuarioId = Object.prototype.hasOwnProperty.call(valores, 'usuario_id')
            ? Number(valores.usuario_id)
            : Number(dados.usuario_id)
        const creci = Object.prototype.hasOwnProperty.call(valores, 'creci')
            ? String(valores.creci).trim().toUpperCase()
            : dados.creci
        const whatsapp = Object.prototype.hasOwnProperty.call(valores, 'whatsapp')
            ? normalizarTelefoneBrasil(valores.whatsapp)
            : dados.whatsapp

        if (!usuarioIdValido(usuarioId) || !creci || !whatsapp) {
            return res.status(400).json({ message: 'Campos informados são inválidos!' })
        }

        if (creci.length > 30) {
            return res.status(400).json({ message: 'CRECI deve possuir no maximo 30 caracteres!' })
        }

        const usuario = await Usuario.findByPk(usuarioId)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const perfilCadastrado = await Corretor.findOne({ where: { usuario_id: usuarioId } })

        if (perfilCadastrado && Number(perfilCadastrado.id) !== Number(id)) {
            return res.status(409).json({ message: 'Usuário já possui perfil de corretor!' })
        }

        const creciCadastrado = await Corretor.findOne({ where: { creci: creci } })

        if (creciCadastrado && Number(creciCadastrado.id) !== Number(id)) {
            return res.status(409).json({ message: 'CRECI já cadastrado!' })
        }

        const usuarioAnterior = await Usuario.findByPk(dados.usuario_id)

        await conn.transaction(async (transaction) => {
            await dados.update({
                usuario_id: usuarioId,
                creci: creci,
                whatsapp: whatsapp
            }, { transaction: transaction })

            if (usuarioAnterior && Number(usuarioAnterior.id) !== usuarioId &&
                usuarioAnterior.tipo === 'CORRETOR') {
                await usuarioAnterior.update({ tipo: 'CLIENTE' }, { transaction: transaction })
            }

            if (usuario.tipo !== 'ADMIN' && usuario.tipo !== 'CORRETOR') {
                await usuario.update({ tipo: 'CORRETOR' }, { transaction: transaction })
            }
        })

        dados = await Corretor.findByPk(id)
        res.status(200).json({ message: 'Corretor atualizado parcialmente com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar corretor!', err)
        res.status(500).json({ message: 'Erro ao atualizar corretor!' })
    }
}

const apagar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await Corretor.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Corretor não encontrado!' })
        }

        const imovelRelacionado = await Imovel.findOne({ where: { corretor_id: id } })

        if (imovelRelacionado) {
            return res.status(409).json({
                message: 'Corretor não pode ser excluído porque possui imóveis relacionados!'
            })
        }

        const selecaoRelacionada = await Selecao.findOne({ where: { corretor_id: id } })

        if (selecaoRelacionada) {
            return res.status(409).json({
                message: 'Corretor não pode ser excluído porque possui seleções relacionadas!'
            })
        }

        const usuario = await Usuario.findByPk(dados.usuario_id)

        await conn.transaction(async (transaction) => {
            await dados.destroy({ transaction: transaction })

            if (usuario && usuario.tipo === 'CORRETOR') {
                await usuario.update({ tipo: 'CLIENTE' }, { transaction: transaction })
            }
        })

        res.status(200).json({ message: 'Corretor excluído com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir corretor!', err)
        res.status(500).json({ message: 'Erro ao excluir corretor!' })
    }
}

module.exports = {
    cadastrar,
    listar,
    consultar,
    atualizar,
    atualizarParcial,
    apagar
}
