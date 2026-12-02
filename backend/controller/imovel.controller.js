const { Op } = require('sequelize')
const conn = require('../db/conn')
const Usuario = require('../models/Usuario')
const Categoria = require('../models/Categoria')
const Corretor = require('../models/Corretor')
const Imovel = require('../models/Imovel')
const ImovelImagem = require('../models/ImovelImagem')
const ImovelVideo = require('../models/ImovelVideo')
const SelecaoImovel = require('../models/SelecaoImovel')
const { validarUrlHttp } = require('../utils/validacoes')
const { removerImagemPorUrl, removerVideoPorUrl } = require('../services/imagem.service')
const { normalizarGaleriaImovel, normalizarVideoImovel } = require('../utils/galeria-imovel')

const relacionamentosImovel = [
    {
        model: Categoria,
        as: 'categoriaImovel',
        attributes: ['id', 'nome']
    },
    {
        model: Corretor,
        as: 'corretorImovel',
        attributes: ['id', 'creci', 'whatsapp'],
        include: [
            {
                model: Usuario,
                as: 'usuarioCorretor',
                attributes: ['id', 'nome']
            }
        ]
    },
    {
        model: ImovelImagem,
        as: 'imagens',
        attributes: ['id', 'url', 'ordem'],
        separate: true,
        order: [['ordem', 'ASC']]
    },
    {
        model: ImovelVideo,
        as: 'video',
        attributes: ['id', 'url']
    }
]

const camposPermitidos = [
    'titulo',
    'descricao',
    'valor',
    'quartos',
    'banheiros',
    'area_m2',
    'cep',
    'rua',
    'bairro',
    'cidade',
    'status',
    'categoria_id',
    'corretor_id',
    'imagem_url',
    'imagens',
    'video_url',
    'destaque'
]

const camposObrigatorios = [
    'titulo',
    'descricao',
    'valor',
    'quartos',
    'banheiros',
    'area_m2',
    'cep',
    'rua',
    'bairro',
    'cidade',
    'status',
    'categoria_id',
    'corretor_id'
]

const statusPermitidos = ['DISPONIVEL', 'RESERVADO', 'VENDIDO']

function possuiCampoVazio(valores, campos) {
    return campos.some((campo) => {
        if (!Object.prototype.hasOwnProperty.call(valores, campo)) {
            return true
        }

        if (valores[campo] === null || valores[campo] === undefined) {
            return true
        }

        return typeof valores[campo] === 'string' && !valores[campo].trim()
    })
}

function validarValoresNumericos(valores) {
    if (Object.prototype.hasOwnProperty.call(valores, 'valor') &&
        (!Number.isFinite(Number(valores.valor)) || Number(valores.valor) <= 0)) {
        return false
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'area_m2') &&
        (!Number.isFinite(Number(valores.area_m2)) || Number(valores.area_m2) <= 0)) {
        return false
    }

    const camposInteiros = ['quartos', 'banheiros', 'categoria_id', 'corretor_id']

    for (const campo of camposInteiros) {
        if (Object.prototype.hasOwnProperty.call(valores, campo)) {
            const numero = Number(valores[campo])
            const minimo = campo === 'quartos' || campo === 'banheiros' ? 0 : 1

            if (!Number.isInteger(numero) || numero < minimo) {
                return false
            }
        }
    }

    return true
}

function montarDados(valores) {
    const dados = {}
    const camposTexto = ['titulo', 'descricao', 'rua', 'bairro', 'cidade']
    const camposNumericos = [
        'valor',
        'quartos',
        'banheiros',
        'area_m2',
        'categoria_id',
        'corretor_id'
    ]

    for (const campo of camposPermitidos) {
        if (!Object.prototype.hasOwnProperty.call(valores, campo)) {
            continue
        }

        if (camposTexto.includes(campo)) {
            dados[campo] = String(valores[campo]).trim()
        } else if (camposNumericos.includes(campo)) {
            dados[campo] = Number(valores[campo])
        } else if (campo === 'cep') {
            dados.cep = String(valores.cep).replace(/\D/g, '')
        } else if (campo === 'status') {
            dados.status = String(valores.status).trim().toUpperCase()
        } else if (campo === 'imagem_url') {
            dados.imagem_url = valores.imagem_url
                ? String(valores.imagem_url).trim()
                : null
        } else if (campo === 'destaque') {
            dados.destaque = valores.destaque
        }
    }

    return dados
}

function validarDadosImovel(dados) {
    if (!validarValoresNumericos(dados)) {
        return 'Valores numéricos inválidos!'
    }

    if (Object.prototype.hasOwnProperty.call(dados, 'cep') && dados.cep.length !== 8) {
        return 'CEP inválido!'
    }

    if (Object.prototype.hasOwnProperty.call(dados, 'status') &&
        !statusPermitidos.includes(dados.status)) {
        return 'Status do imóvel inválido!'
    }

    if (Object.prototype.hasOwnProperty.call(dados, 'destaque') &&
        typeof dados.destaque !== 'boolean') {
        return 'O campo destaque deve ser verdadeiro ou falso!'
    }

    const limitesTexto = {
        titulo: 150,
        descricao: 5000,
        rua: 150,
        bairro: 100,
        cidade: 100
    }

    for (const [campo, limite] of Object.entries(limitesTexto)) {
        if (Object.prototype.hasOwnProperty.call(dados, campo) &&
            String(dados[campo]).length > limite) {
            return `${campo} excede o limite de ${limite} caracteres!`
        }
    }

    if (dados.imagem_url) {
        if (!validarUrlHttp(dados.imagem_url, 500)) {
            return 'URL da imagem invalida!'
        }
    }

    return null
}

async function validarCategoriaECorretor(categoriaId, corretorId) {
    const categoria = await Categoria.findByPk(categoriaId)

    if (!categoria) {
        return { status: 404, message: 'Categoria não encontrada!' }
    }

    const corretor = await Corretor.findByPk(corretorId)

    if (!corretor) {
        return { status: 404, message: 'Corretor não encontrado!' }
    }

    return null
}

function parametroPreenchido(valor) {
    return valor !== undefined && valor !== null && String(valor).trim() !== ''
}

async function removerImagemInternaSemInterromper(urlImagem) {
    try {
        await removerImagemPorUrl(urlImagem)
    } catch (erro) {
        console.error('Nao foi possivel remover a imagem antiga do bucket.', erro)
    }
}

async function removerImagensInternasSemInterromper(urls) {
    const urlsUnicas = [...new Set((urls || []).filter(Boolean))]
    await Promise.all(urlsUnicas.map((url) => removerImagemInternaSemInterromper(url)))
}

async function removerVideoInternoSemInterromper(urlVideo) {
    try {
        await removerVideoPorUrl(urlVideo)
    } catch (erro) {
        console.error('Nao foi possivel remover o video antigo do bucket.', erro)
    }
}

function urlsAtuaisDoImovel(imovel) {
    const urls = Array.isArray(imovel.imagens)
        ? imovel.imagens
            .slice()
            .sort((a, b) => Number(a.ordem) - Number(b.ordem))
            .map((imagem) => imagem.url)
            .filter(Boolean)
        : []

    if (urls.length === 0 && imovel.imagem_url) {
        urls.push(imovel.imagem_url)
    }

    return [...new Set(urls)]
}

async function substituirGaleria(imovelId, urls, transaction) {
    await ImovelImagem.destroy({
        where: { imovel_id: imovelId },
        transaction
    })

    if (urls.length > 0) {
        await ImovelImagem.bulkCreate(urls.map((url, ordem) => ({
            imovel_id: imovelId,
            url,
            ordem
        })), { transaction })
    }
}

async function substituirVideo(imovelId, url, transaction) {
    await ImovelVideo.destroy({
        where: { imovel_id: imovelId },
        transaction
    })

    if (url) {
        await ImovelVideo.create({
            imovel_id: imovelId,
            url
        }, { transaction })
    }
}

async function consultarImovelCompleto(id, transaction) {
    return Imovel.findByPk(id, {
        include: relacionamentosImovel,
        transaction
    })
}

const buscar = async (req, res) => {
    const {
        titulo,
        cidade,
        bairro,
        categoria,
        precoMin,
        precoMax,
        quartos,
        status,
        ordenar
    } = req.query

    const precoMinInformado = parametroPreenchido(precoMin)
    const precoMaxInformado = parametroPreenchido(precoMax)
    const quartosInformado = parametroPreenchido(quartos)

    const precoMinNumero = precoMinInformado ? Number(precoMin) : null
    const precoMaxNumero = precoMaxInformado ? Number(precoMax) : null
    const quartosNumero = quartosInformado ? Number(quartos) : null

    if ((precoMinInformado && (!Number.isFinite(precoMinNumero) || precoMinNumero < 0)) ||
        (precoMaxInformado && (!Number.isFinite(precoMaxNumero) || precoMaxNumero < 0))) {
        return res.status(400).json({ message: 'Preço mínimo ou máximo inválido!' })
    }

    if (precoMinInformado && precoMaxInformado && precoMinNumero > precoMaxNumero) {
        return res.status(400).json({ message: 'Preço mínimo não pode ser maior que o preço máximo!' })
    }

    if (quartosInformado && (!Number.isInteger(quartosNumero) || quartosNumero < 0)) {
        return res.status(400).json({ message: 'Quantidade de quartos inválida!' })
    }

    const statusNormalizado = parametroPreenchido(status)
        ? String(status).trim().toUpperCase()
        : null

    if (statusNormalizado && !statusPermitidos.includes(statusNormalizado)) {
        return res.status(400).json({ message: 'Status do imóvel inválido!' })
    }

    const ordenacoes = {
        'menor-preco': [['valor', 'ASC']],
        'maior-preco': [['valor', 'DESC']],
        'mais-recentes': [['id', 'DESC']]
    }

    const ordenarNormalizado = parametroPreenchido(ordenar)
        ? String(ordenar).trim().toLowerCase()
        : null

    if (ordenarNormalizado && !ordenacoes[ordenarNormalizado]) {
        return res.status(400).json({ message: 'Ordenação inválida!' })
    }

    const filtros = {}

    if (parametroPreenchido(titulo)) {
        filtros.titulo = { [Op.like]: `%${String(titulo).trim()}%` }
    }

    if (parametroPreenchido(cidade)) {
        filtros.cidade = { [Op.like]: `%${String(cidade).trim()}%` }
    }

    if (parametroPreenchido(bairro)) {
        filtros.bairro = { [Op.like]: `%${String(bairro).trim()}%` }
    }

    if (precoMinInformado || precoMaxInformado) {
        filtros.valor = {}

        if (precoMinInformado) {
            filtros.valor[Op.gte] = precoMinNumero
        }

        if (precoMaxInformado) {
            filtros.valor[Op.lte] = precoMaxNumero
        }
    }

    if (quartosInformado) {
        filtros.quartos = { [Op.gte]: quartosNumero }
    }

    if (statusNormalizado) {
        filtros.status = statusNormalizado
    }

    try {
        if (parametroPreenchido(categoria)) {
            const nomeCategoria = String(categoria).trim()
            const categoriaEncontrada = await Categoria.findOne({
                where: { nome: nomeCategoria }
            })

            if (!categoriaEncontrada) {
                return res.status(200).json([])
            }

            filtros.categoria_id = categoriaEncontrada.id
        }

        const opcoes = {
            where: filtros,
            include: relacionamentosImovel
        }

        if (ordenarNormalizado) {
            opcoes.order = ordenacoes[ordenarNormalizado]
        }

        const dados = await Imovel.findAll(opcoes)
        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao buscar imóveis!', err)
        res.status(500).json({ message: 'Erro ao buscar imóveis!' })
    }
}

const cadastrar = async (req, res) => {
    const valores = req.body || {}

    if (possuiCampoVazio(valores, camposObrigatorios)) {
        return res.status(400).json({ message: 'Campos obrigatórios inválidos!' })
    }

    const dadosImovel = montarDados(valores)
    const galeria = normalizarGaleriaImovel(valores)
    const video = normalizarVideoImovel(valores)

    if (galeria.erro) {
        return res.status(400).json({ message: galeria.erro })
    }

    if (video.erro) {
        return res.status(400).json({ message: video.erro })
    }

    if (galeria.informada) {
        dadosImovel.imagem_url = galeria.urls[0] || null
    }

    const erroValidacao = validarDadosImovel(dadosImovel)

    if (erroValidacao) {
        return res.status(400).json({ message: erroValidacao })
    }

    try {
        const erroRelacionamento = await validarCategoriaECorretor(
            dadosImovel.categoria_id,
            dadosImovel.corretor_id
        )

        if (erroRelacionamento) {
            return res.status(erroRelacionamento.status).json({
                message: erroRelacionamento.message
            })
        }

        let imovelId

        await conn.transaction(async (transaction) => {
            const novoImovel = await Imovel.create(dadosImovel, { transaction })
            imovelId = novoImovel.id

            if (galeria.informada) {
                await substituirGaleria(imovelId, galeria.urls, transaction)
            }

            if (video.informado) {
                await substituirVideo(imovelId, video.url, transaction)
            }
        })

        const dados = await consultarImovelCompleto(imovelId)
        res.status(201).json({ message: 'Imóvel cadastrado com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao cadastrar imóvel!', err)
        res.status(500).json({ message: 'Erro ao cadastrar imóvel!' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Imovel.findAll({ include: relacionamentosImovel })
        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar imóveis!', err)
        res.status(500).json({ message: 'Erro ao listar imóveis!' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await consultarImovelCompleto(id)

        if (!dados) {
            return res.status(404).json({ message: 'Imóvel não encontrado!' })
        }

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar imóvel!', err)
        res.status(500).json({ message: 'Erro ao consultar imóvel!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}

    if (possuiCampoVazio(valores, camposObrigatorios)) {
        return res.status(400).json({ message: 'Todos os campos obrigatórios devem ser enviados no PUT!' })
    }

    const dadosImovel = montarDados(valores)
    const galeria = normalizarGaleriaImovel(valores)
    const video = normalizarVideoImovel(valores)

    if (galeria.erro) {
        return res.status(400).json({ message: galeria.erro })
    }

    if (video.erro) {
        return res.status(400).json({ message: video.erro })
    }

    if (galeria.informada) {
        dadosImovel.imagem_url = galeria.urls[0] || null
    }

    const erroValidacao = validarDadosImovel(dadosImovel)

    if (erroValidacao) {
        return res.status(400).json({ message: erroValidacao })
    }

    try {
        let dados = await consultarImovelCompleto(id)

        if (!dados) {
            return res.status(404).json({ message: 'Imóvel não encontrado!' })
        }

        const erroRelacionamento = await validarCategoriaECorretor(
            dadosImovel.categoria_id,
            dadosImovel.corretor_id
        )

        if (erroRelacionamento) {
            return res.status(erroRelacionamento.status).json({
                message: erroRelacionamento.message
            })
        }

        const imagensAnteriores = urlsAtuaisDoImovel(dados)
        const videoAnterior = dados.video && dados.video.url

        await conn.transaction(async (transaction) => {
            await dados.update(dadosImovel, { transaction })

            if (galeria.informada) {
                await substituirGaleria(dados.id, galeria.urls, transaction)
            }

            if (video.informado) {
                await substituirVideo(dados.id, video.url, transaction)
            }
        })

        if (galeria.informada) {
            const imagensRemovidas = imagensAnteriores.filter((url) => !galeria.urls.includes(url))
            await removerImagensInternasSemInterromper(imagensRemovidas)
        }

        if (video.informado && videoAnterior && videoAnterior !== video.url) {
            await removerVideoInternoSemInterromper(videoAnterior)
        }

        dados = await consultarImovelCompleto(id)

        res.status(200).json({ message: 'Imóvel atualizado com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar imóvel!', err)
        res.status(500).json({ message: 'Erro ao atualizar imóvel!' })
    }
}

const atualizarParcial = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}
    const possuiCampoPermitido = camposPermitidos.some((campo) => {
        return Object.prototype.hasOwnProperty.call(valores, campo)
    })

    if (!possuiCampoPermitido) {
        return res.status(400).json({ message: 'Informe ao menos um campo para atualizar!' })
    }

    const camposInformados = camposObrigatorios.filter((campo) => {
        return Object.prototype.hasOwnProperty.call(valores, campo)
    })

    if (possuiCampoVazio(valores, camposInformados)) {
        return res.status(400).json({ message: 'Campos informados são inválidos!' })
    }

    const dadosImovel = montarDados(valores)
    const galeria = normalizarGaleriaImovel(valores)
    const video = normalizarVideoImovel(valores)

    if (galeria.erro) {
        return res.status(400).json({ message: galeria.erro })
    }

    if (video.erro) {
        return res.status(400).json({ message: video.erro })
    }

    if (galeria.informada) {
        dadosImovel.imagem_url = galeria.urls[0] || null
    }

    const erroValidacao = validarDadosImovel(dadosImovel)

    if (erroValidacao) {
        return res.status(400).json({ message: erroValidacao })
    }

    try {
        let dados = await consultarImovelCompleto(id)

        if (!dados) {
            return res.status(404).json({ message: 'Imóvel não encontrado!' })
        }

        const categoriaId = Object.prototype.hasOwnProperty.call(dadosImovel, 'categoria_id')
            ? dadosImovel.categoria_id
            : dados.categoria_id
        const corretorId = Object.prototype.hasOwnProperty.call(dadosImovel, 'corretor_id')
            ? dadosImovel.corretor_id
            : dados.corretor_id

        const erroRelacionamento = await validarCategoriaECorretor(categoriaId, corretorId)

        if (erroRelacionamento) {
            return res.status(erroRelacionamento.status).json({
                message: erroRelacionamento.message
            })
        }

        const imagensAnteriores = urlsAtuaisDoImovel(dados)
        const videoAnterior = dados.video && dados.video.url

        await conn.transaction(async (transaction) => {
            await dados.update(dadosImovel, { transaction })

            if (galeria.informada) {
                await substituirGaleria(dados.id, galeria.urls, transaction)
            }

            if (video.informado) {
                await substituirVideo(dados.id, video.url, transaction)
            }
        })

        if (galeria.informada) {
            const imagensRemovidas = imagensAnteriores.filter((url) => !galeria.urls.includes(url))
            await removerImagensInternasSemInterromper(imagensRemovidas)
        }

        if (video.informado && videoAnterior && videoAnterior !== video.url) {
            await removerVideoInternoSemInterromper(videoAnterior)
        }

        dados = await consultarImovelCompleto(id)

        res.status(200).json({ message: 'Imóvel atualizado parcialmente com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar imóvel!', err)
        res.status(500).json({ message: 'Erro ao atualizar imóvel!' })
    }
}

const apagar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await consultarImovelCompleto(id)

        if (!dados) {
            return res.status(404).json({ message: 'Imóvel não encontrado!' })
        }

        const selecaoRelacionada = await SelecaoImovel.findOne({
            where: { imovel_id: id },
            attributes: ['id']
        })

        if (selecaoRelacionada) {
            return res.status(409).json({
                message: 'Imóvel não pode ser excluído porque participa de uma seleção!'
            })
        }

        const imagensAnteriores = urlsAtuaisDoImovel(dados)
        const videoAnterior = dados.video && dados.video.url
        await dados.destroy()
        await removerImagensInternasSemInterromper(imagensAnteriores)
        await removerVideoInternoSemInterromper(videoAnterior)
        res.status(200).json({ message: 'Imóvel excluído com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir imóvel!', err)
        res.status(500).json({ message: 'Erro ao excluir imóvel!' })
    }
}

module.exports = {
    buscar,
    cadastrar,
    listar,
    consultar,
    atualizar,
    atualizarParcial,
    apagar
}
