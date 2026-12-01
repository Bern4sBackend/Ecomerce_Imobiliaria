const listaFavoritos = document.getElementById('lista-favoritos')
const statusFavoritos = document.getElementById('status-favoritos')
const quantidadeFavoritos = document.getElementById('quantidade-favoritos')

let imoveisCarregados = []

function atualizarQuantidadeFavoritos(quantidade) {
    quantidadeFavoritos.textContent = quantidade === 1
        ? '1 imóvel'
        : `${quantidade} imóveis`
}

function exibirFavoritos() {
    const idsFavoritos = obterFavoritos()
    const favoritos = imoveisCarregados.filter((imovel) => {
        return idsFavoritos.includes(Number(imovel.id))
    })

    listaFavoritos.innerHTML = ''
    atualizarQuantidadeFavoritos(favoritos.length)

    if (favoritos.length === 0) {
        statusFavoritos.textContent = 'Você ainda não adicionou nenhum imóvel aos favoritos.'
        statusFavoritos.className = 'mensagem-status mensagem-vazia'
        return
    }

    favoritos.forEach((imovel) => {
        listaFavoritos.appendChild(criarCardImovel(imovel))
    })

    statusFavoritos.textContent = ''
    statusFavoritos.className = 'mensagem-status'
}

async function carregarFavoritos() {
    statusFavoritos.textContent = 'Carregando favoritos...'
    statusFavoritos.className = 'mensagem-status'

    try {
        const resposta = await fetch(`${API_URL}/imoveis`)
        const dados = await resposta.json()

        if (!resposta.ok) {
            throw new Error(dados.message || 'Não foi possível carregar os imóveis favoritos.')
        }

        imoveisCarregados = dados
        exibirFavoritos()
    } catch (err) {
        console.error('Erro ao carregar favoritos:', err)
        atualizarQuantidadeFavoritos(0)
        statusFavoritos.textContent = err.message
        statusFavoritos.className = 'mensagem-status mensagem-erro'
    }
}

window.addEventListener('favoritosAtualizados', exibirFavoritos)
window.addEventListener('storage', exibirFavoritos)

carregarFavoritos()
