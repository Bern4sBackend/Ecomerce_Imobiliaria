const crypto = require('crypto')
const conn = require('../db/conn')
const Usuario = require('../models/Usuario')
const Corretor = require('../models/Corretor')
const Categoria = require('../models/Categoria')
const Imovel = require('../models/Imovel')
const Selecao = require('../models/Selecao')
const SelecaoImovel = require('../models/SelecaoImovel')

const CARACTERES_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function gerarCodigo() {
    const bytes = crypto.randomBytes(6)

    return Array.from(bytes, (byte) => {
        return CARACTERES_CODIGO[byte % CARACTERES_CODIGO.length]
    }).join('')
}

async function gerarCodigoUnico(transaction) {
    for (let tentativa = 0; tentativa < 10; tentativa++) {
        const codigo = gerarCodigo()
        const codigoExistente = await Selecao.findOne({
            where: { codigo: codigo },
            transaction: transaction
        })

        if (!codigoExistente) {
            return codigo
        }
    }

    throw new Error('Não foi possível gerar um código único para a seleção.')
}

async function localizarCorretorAutenticado(usuario) {
    if (!usuario || (usuario.tipo !== 'CORRETOR' && usuario.tipo !== 'ADMIN')) {
        return null
    }

    return Corretor.findOne({ where: { usuario_id: usuario.id } })
}

function validarIdsImoveis(imoveis) {
    if (!Array.isArray(imoveis) || imoveis.length === 0) {
        return { erro: 'Informe pelo menos um imóvel para criar a seleção!' }
    }

    const ids = imoveis.map((id) => Number(id))
    const possuiIdInvalido = ids.some((id) => !Number.isInteger(id) || id <= 0)

    if (possuiIdInvalido) {
        return { erro: 'Todos os IDs de imóveis devem ser números inteiros válidos!' }
    }

    if (new Set(ids).size !== ids.length) {
        return { erro: 'Não repita o mesmo imóvel na seleção!' }
    }

    return { ids: ids }
}

const criar = async (req, res) => {
    try {
        const corretor = await localizarCorretorAutenticado(req.usuario)

        if (!corretor) {
            return res.status(403).json({
                message: 'É necessário possuir um perfil de corretor para criar seleções!'
            })
        }

        const valores = req.body || {}
        const validacao = validarIdsImoveis(valores.imoveis)

        if (validacao.erro) {
            return res.status(400).json({ message: validacao.erro })
        }

        const imoveisEncontrados = await Imovel.findAll({
            where: { id: validacao.ids },
            attributes: ['id']
        })

        if (imoveisEncontrados.length !== validacao.ids.length) {
            return res.status(404).json({
                message: 'Um ou mais imóveis informados não foram encontrados!'
            })
        }

        const dados = await conn.transaction(async (transaction) => {
            const codigo = await gerarCodigoUnico(transaction)
            const novaSelecao = await Selecao.create({
                codigo: codigo,
                corretor_id: corretor.id
            }, { transaction: transaction })

            const relacionamentos = validacao.ids.map((imovelId) => {
                return {
                    selecao_id: novaSelecao.id,
                    imovel_id: imovelId
                }
            })

            await SelecaoImovel.bulkCreate(relacionamentos, { transaction: transaction })

            return {
                id: novaSelecao.id,
                codigo: novaSelecao.codigo,
                criado_em: novaSelecao.criado_em,
                link: `selecao.html?codigo=${novaSelecao.codigo}`,
                imoveis: validacao.ids
            }
        })

        res.status(201).json({
            message: 'Seleção criada com sucesso!',
            dados: dados
        })
    } catch (err) {
        console.error('Erro ao criar seleção!', err)
        res.status(500).json({ message: 'Erro ao criar seleção!' })
    }
}

const consultarPorCodigo = async (req, res) => {
    const codigo = String(req.params.codigo || '').trim().toUpperCase()

    try {
        const dados = await Selecao.findOne({
            where: { codigo: codigo },
            attributes: ['codigo', 'criado_em'],
            include: [
                {
                    model: Corretor,
                    as: 'corretorSelecao',
                    attributes: ['creci', 'whatsapp'],
                    include: [
                        {
                            model: Usuario,
                            as: 'usuarioCorretor',
                            attributes: ['nome']
                        }
                    ]
                },
                {
                    model: Imovel,
                    as: 'imoveisSelecao',
                    through: { attributes: [] },
                    include: [
                        {
                            model: Categoria,
                            as: 'categoriaImovel',
                            attributes: ['id', 'nome']
                        }
                    ]
                }
            ]
        })

        if (!dados) {
            return res.status(404).json({ message: 'Seleção não encontrada!' })
        }

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar seleção!', err)
        res.status(500).json({ message: 'Erro ao consultar seleção!' })
    }
}

const listarMinhas = async (req, res) => {
    try {
        const corretor = await localizarCorretorAutenticado(req.usuario)

        if (!corretor) {
            return res.status(403).json({
                message: 'É necessário possuir um perfil de corretor para consultar seleções!'
            })
        }

        const selecoes = await Selecao.findAll({
            where: { corretor_id: corretor.id },
            attributes: ['id', 'codigo', 'criado_em'],
            include: [
                {
                    model: Imovel,
                    as: 'imoveisSelecao',
                    attributes: ['id', 'titulo', 'valor', 'status'],
                    through: { attributes: [] }
                }
            ],
            order: [['criado_em', 'DESC']]
        })

        const dados = selecoes.map((selecao) => {
            const valores = selecao.toJSON()
            valores.link = `selecao.html?codigo=${valores.codigo}`
            return valores
        })

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar seleções do corretor!', err)
        res.status(500).json({ message: 'Erro ao listar seleções do corretor!' })
    }
}

const apagar = async (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'ID da seleção inválido!' })
    }

    try {
        const corretor = await localizarCorretorAutenticado(req.usuario)

        if (!corretor) {
            return res.status(403).json({
                message: 'É necessário possuir um perfil de corretor para excluir seleções!'
            })
        }

        const selecao = await Selecao.findByPk(id)

        if (!selecao) {
            return res.status(404).json({ message: 'Seleção não encontrada!' })
        }

        if (Number(selecao.corretor_id) !== Number(corretor.id)) {
            return res.status(403).json({
                message: 'Você não pode excluir a seleção de outro corretor!'
            })
        }

        await conn.transaction(async (transaction) => {
            await SelecaoImovel.destroy({
                where: { selecao_id: selecao.id },
                transaction: transaction
            })

            await selecao.destroy({ transaction: transaction })
        })

        res.status(200).json({ message: 'Seleção excluída com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir seleção!', err)
        res.status(500).json({ message: 'Erro ao excluir seleção!' })
    }
}

module.exports = {
    criar,
    consultarPorCodigo,
    listarMinhas,
    apagar
}
