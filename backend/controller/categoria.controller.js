const Categoria = require('../models/Categoria')
const Imovel = require('../models/Imovel')

const cadastrar = async (req, res) => {
    const valores = req.body || {}

    if (!valores.nome || !String(valores.nome).trim()) {
        return res.status(400).json({ message: 'Nome da categoria é obrigatório!' })
    }

    const nome = String(valores.nome).trim()

    if (nome.length > 60) {
        return res.status(400).json({ message: 'Nome da categoria deve possuir no maximo 60 caracteres!' })
    }

    try {
        const categoriaCadastrada = await Categoria.findOne({ where: { nome: nome } })

        if (categoriaCadastrada) {
            return res.status(409).json({ message: 'Categoria já cadastrada!' })
        }

        const dados = await Categoria.create({ nome: nome })
        res.status(201).json({ message: 'Categoria cadastrada com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao cadastrar categoria!', err)
        res.status(500).json({ message: 'Erro ao cadastrar categoria!' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Categoria.findAll()
        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar categorias!', err)
        res.status(500).json({ message: 'Erro ao listar categorias!' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await Categoria.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Categoria não encontrada!' })
        }

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar categoria!', err)
        res.status(500).json({ message: 'Erro ao consultar categoria!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}

    if (!valores.nome || !String(valores.nome).trim()) {
        return res.status(400).json({ message: 'Nome da categoria é obrigatório!' })
    }

    const nome = String(valores.nome).trim()

    if (nome.length > 60) {
        return res.status(400).json({ message: 'Nome da categoria deve possuir no maximo 60 caracteres!' })
    }

    try {
        let dados = await Categoria.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Categoria não encontrada!' })
        }

        const categoriaCadastrada = await Categoria.findOne({ where: { nome: nome } })

        if (categoriaCadastrada && Number(categoriaCadastrada.id) !== Number(id)) {
            return res.status(409).json({ message: 'Categoria já cadastrada!' })
        }

        await dados.update({ nome: nome })
        dados = await Categoria.findByPk(id)

        res.status(200).json({ message: 'Categoria atualizada com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar categoria!', err)
        res.status(500).json({ message: 'Erro ao atualizar categoria!' })
    }
}

const atualizarParcial = async (req, res) => {
    const id = req.params.id
    const valores = req.body || {}

    if (!valores.nome || !String(valores.nome).trim()) {
        return res.status(400).json({ message: 'Informe o nome que será atualizado!' })
    }

    const nome = String(valores.nome).trim()

    if (nome.length > 60) {
        return res.status(400).json({ message: 'Nome da categoria deve possuir no maximo 60 caracteres!' })
    }

    try {
        let dados = await Categoria.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Categoria não encontrada!' })
        }

        const categoriaCadastrada = await Categoria.findOne({ where: { nome: nome } })

        if (categoriaCadastrada && Number(categoriaCadastrada.id) !== Number(id)) {
            return res.status(409).json({ message: 'Categoria já cadastrada!' })
        }

        await dados.update({ nome: nome })
        dados = await Categoria.findByPk(id)

        res.status(200).json({ message: 'Categoria atualizada parcialmente com sucesso!', dados })
    } catch (err) {
        console.error('Erro ao atualizar categoria!', err)
        res.status(500).json({ message: 'Erro ao atualizar categoria!' })
    }
}

const apagar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await Categoria.findByPk(id)

        if (!dados) {
            return res.status(404).json({ message: 'Categoria não encontrada!' })
        }

        const imovelRelacionado = await Imovel.findOne({ where: { categoria_id: id } })

        if (imovelRelacionado) {
            return res.status(409).json({
                message: 'Categoria não pode ser excluída porque possui imóveis relacionados!'
            })
        }

        await dados.destroy()
        res.status(200).json({ message: 'Categoria excluída com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir categoria!', err)
        res.status(500).json({ message: 'Erro ao excluir categoria!' })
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

