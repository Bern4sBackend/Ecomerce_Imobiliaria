const { fn, col } = require('sequelize')
const Categoria = require('../models/Categoria')
const Corretor = require('../models/Corretor')
const Imovel = require('../models/Imovel')

async function consultarTotaisPorStatus() {
    const contagens = await Imovel.findAll({
        attributes: [
            'status',
            [fn('COUNT', col('id')), 'total']
        ],
        group: ['status'],
        raw: true
    })

    const totais = {
        DISPONIVEL: 0,
        RESERVADO: 0,
        VENDIDO: 0
    }

    contagens.forEach((item) => {
        if (Object.prototype.hasOwnProperty.call(totais, item.status)) {
            totais[item.status] = Number(item.total)
        }
    })

    return totais
}

const imoveisPorCategoria = async (req, res) => {
    try {
        const contagens = await Categoria.findAll({
            attributes: [
                'id',
                'nome',
                [fn('COUNT', col('imoveisCategoria.id')), 'total']
            ],
            include: [
                {
                    model: Imovel,
                    as: 'imoveisCategoria',
                    attributes: [],
                    required: false
                }
            ],
            group: ['categoria.id', 'categoria.nome'],
            order: [['nome', 'ASC']],
            raw: true
        })

        const dados = contagens.map((item) => {
            return {
                categoria: item.nome,
                total: Number(item.total)
            }
        })

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao gerar relatório de imóveis por categoria!', err)
        res.status(500).json({ message: 'Erro ao gerar relatório de imóveis por categoria!' })
    }
}

const imoveisPorStatus = async (req, res) => {
    try {
        const totais = await consultarTotaisPorStatus()
        const dados = Object.entries(totais).map(([status, total]) => {
            return { status: status, total: total }
        })

        res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao gerar relatório de imóveis por status!', err)
        res.status(500).json({ message: 'Erro ao gerar relatório de imóveis por status!' })
    }
}

const resumo = async (req, res) => {
    try {
        const [totalImoveis, totalCorretores, totalCategorias, totaisStatus] = await Promise.all([
            Imovel.count(),
            Corretor.count(),
            Categoria.count(),
            consultarTotaisPorStatus()
        ])

        res.status(200).json({
            total_imoveis: totalImoveis,
            imoveis_disponiveis: totaisStatus.DISPONIVEL,
            imoveis_reservados: totaisStatus.RESERVADO,
            imoveis_vendidos: totaisStatus.VENDIDO,
            total_corretores: totalCorretores,
            total_categorias: totalCategorias
        })
    } catch (err) {
        console.error('Erro ao gerar resumo do dashboard!', err)
        res.status(500).json({ message: 'Erro ao gerar resumo do dashboard!' })
    }
}

module.exports = {
    imoveisPorCategoria,
    imoveisPorStatus,
    resumo
}
