const formFiltros = document.getElementById('form-filtros')
const btnLimpar = document.getElementById('btn-limpar')
const listaImoveis = document.getElementById('lista-imoveis')
const statusCatalogo = document.getElementById('status-catalogo')
const quantidadeResultados = document.getElementById('quantidade-resultados')
const selectCategoria = document.getElementById('categoria')

function atualizarQuantidade(quantidade) {
    quantidadeResultados.textContent = quantidade === 1
        ? '1 imóvel'
        : `${quantidade} imóveis`
}

function exibirImoveis(imoveis) {
    listaImoveis.innerHTML = ''
    atualizarQuantidade(imoveis.length)

    if (imoveis.length === 0) {
        statusCatalogo.textContent = 'Nenhum imóvel foi encontrado com esses filtros.'
        statusCatalogo.className = 'mensagem-status mensagem-vazia'
        return
    }

    imoveis.forEach((imovel) => {
        listaImoveis.appendChild(criarCardImovel(imovel))
    })

    statusCatalogo.textContent = ''
    statusCatalogo.className = 'mensagem-status'
}

async function buscarImoveis(url) {
    statusCatalogo.textContent = 'Carregando imóveis...'
    statusCatalogo.className = 'mensagem-status'
    listaImoveis.innerHTML = ''

    try {
        const resposta = await fetch(url)
        const dados = await resposta.json()

        if (!resposta.ok) {
            throw new Error(dados.message || 'Não foi possível carregar os imóveis.')
        }

        exibirImoveis(dados)
    } catch (err) {
        console.error('Erro ao carregar catálogo:', err)
        atualizarQuantidade(0)
        statusCatalogo.textContent = err.message
        statusCatalogo.className = 'mensagem-status mensagem-erro'
    }
}

async function carregarCategorias() {
    try {
        const resposta = await fetch(`${API_URL}/categorias`)

        if (!resposta.ok) {
            throw new Error('Não foi possível carregar as categorias.')
        }

        const categorias = await resposta.json()

        categorias.forEach((categoria) => {
            const option = document.createElement('option')
            option.value = categoria.nome
            option.textContent = categoria.nome
            selectCategoria.appendChild(option)
        })
    } catch (err) {
        console.error('Erro ao carregar categorias:', err)
    }
}

formFiltros.addEventListener('submit', (event) => {
    event.preventDefault()

    const dadosFormulario = new FormData(formFiltros)
    const parametros = new URLSearchParams()

    for (const [nome, valor] of dadosFormulario.entries()) {
        if (String(valor).trim()) {
            parametros.append(nome, String(valor).trim())
        }
    }

    const query = parametros.toString()
    const url = query
        ? `${API_URL}/imoveis/buscar?${query}`
        : `${API_URL}/imoveis`

    buscarImoveis(url)
})

btnLimpar.addEventListener('click', () => {
    formFiltros.reset()
    buscarImoveis(`${API_URL}/imoveis`)
})

carregarCategorias()
buscarImoveis(`${API_URL}/imoveis`)

