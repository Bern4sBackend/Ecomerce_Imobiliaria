const listaDestaques = document.getElementById('lista-destaques')
const statusDestaques = document.getElementById('status-destaques')

async function carregarDestaques() {
    try {
        const resposta = await fetch(`${API_URL}/imoveis`)

        if (!resposta.ok) {
            throw new Error('Não foi possível carregar os imóveis.')
        }

        const imoveis = await resposta.json()
        const destaques = imoveis.filter((imovel) => imovel.destaque).slice(0, 6)

        listaDestaques.innerHTML = ''

        if (destaques.length === 0) {
            statusDestaques.textContent = 'Nenhum imóvel em destaque está disponível no momento.'
            statusDestaques.className = 'mensagem-status mensagem-vazia'
            return
        }

        destaques.forEach((imovel) => {
            listaDestaques.appendChild(criarCardImovel(imovel))
        })

        statusDestaques.textContent = ''
    } catch (err) {
        console.error('Erro ao carregar destaques:', err)
        statusDestaques.textContent = 'Não foi possível carregar os imóveis em destaque. Verifique se a API está funcionando.'
        statusDestaques.className = 'mensagem-status mensagem-erro'
    }
}

carregarDestaques()

