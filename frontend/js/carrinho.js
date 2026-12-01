const listaCarrinho = document.getElementById('lista-carrinho')
const statusCarrinho = document.getElementById('status-carrinho')
const resumoCarrinho = document.getElementById('resumo-carrinho')
let imoveisCarrinho = []

function atualizarResumoCarrinho(imoveis) {
    const quantidade = imoveis.length
    const total = imoveis.reduce((soma, imovel) => {
        const valor = Number(imovel.valor)
        return soma + (Number.isFinite(valor) ? valor : 0)
    }, 0)

    document.getElementById('quantidade-carrinho').textContent = quantidade === 1
        ? '1 imóvel'
        : `${quantidade} imóveis`
    document.getElementById('resumo-quantidade').textContent = String(quantidade)
    document.getElementById('resumo-total').textContent = formatarValor(total)
}

function limparContatos() {
    document.getElementById('contatos-carrinho').hidden = true
    document.getElementById('lista-contatos-carrinho').innerHTML = ''
    document.getElementById('aviso-carrinho').hidden = true
}

async function carregarCarrinho() {
    const ids = obterCarrinho()
    listaCarrinho.innerHTML = ''
    limparContatos()

    if (ids.length === 0) {
        imoveisCarrinho = []
        atualizarResumoCarrinho([])
        statusCarrinho.textContent = 'Seu carrinho está vazio. Adicione imóveis pela Home, pelo catálogo ou pelos detalhes.'
        statusCarrinho.className = 'mensagem-status mensagem-vazia'
        statusCarrinho.hidden = false
        resumoCarrinho.hidden = true
        return
    }

    statusCarrinho.textContent = 'Atualizando os dados dos imóveis...'
    statusCarrinho.className = 'mensagem-status'
    statusCarrinho.hidden = false

    try {
        const resultados = await Promise.all(ids.map(async (id) => {
            const resposta = await fetch(`${API_URL}/imoveis/${encodeURIComponent(id)}`)

            if (resposta.status === 404) return null

            const dados = await resposta.json()
            if (!resposta.ok) throw new Error(dados.message || 'Não foi possível atualizar o carrinho.')
            return dados
        }))

        imoveisCarrinho = resultados.filter(Boolean)
        const idsExistentes = imoveisCarrinho.map((imovel) => Number(imovel.id))

        if (idsExistentes.length !== ids.length) {
            localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(idsExistentes))
            atualizarIndicadorCarrinho()
        }

        listaCarrinho.innerHTML = ''
        imoveisCarrinho.forEach((imovel) => listaCarrinho.appendChild(criarCardImovel(imovel)))
        atualizarResumoCarrinho(imoveisCarrinho)
        resumoCarrinho.hidden = imoveisCarrinho.length === 0

        if (imoveisCarrinho.length === 0) {
            statusCarrinho.textContent = 'Os imóveis salvos não estão mais disponíveis no catálogo.'
            statusCarrinho.className = 'mensagem-status mensagem-vazia'
        } else if (idsExistentes.length !== ids.length) {
            statusCarrinho.textContent = 'Um ou mais imóveis removidos do catálogo foram retirados do carrinho.'
            statusCarrinho.className = 'mensagem-status mensagem-vazia'
        } else {
            statusCarrinho.hidden = true
        }
    } catch (err) {
        console.error('Erro ao carregar carrinho:', err)
        imoveisCarrinho = []
        atualizarResumoCarrinho([])
        resumoCarrinho.hidden = true
        statusCarrinho.textContent = err.message
        statusCarrinho.className = 'mensagem-status mensagem-erro'
        statusCarrinho.hidden = false
    }
}

function criarMensagemInteresse(imoveis) {
    const linhas = imoveis.map((imovel) => {
        const link = new URL(`./detalhes.html?id=${encodeURIComponent(imovel.id)}`, window.location.href).href
        return `- ${imovel.titulo} | ${formatarValor(imovel.valor)} | ${link}`
    })

    return [
        'Olá! Tenho interesse nos seguintes imóveis:',
        '',
        ...linhas,
        '',
        'Gostaria de receber mais informações.'
    ].join('\n')
}

function finalizarInteresse() {
    limparContatos()
    const { grupos, semContato } = agruparImoveisPorCorretor(imoveisCarrinho)

    const listaContatos = document.getElementById('lista-contatos-carrinho')

    grupos.forEach(({ corretor, imoveis }) => {
        const usuario = corretor.usuarioCorretor
        const nome = usuario && usuario.nome ? usuario.nome : 'Corretor responsável'
        const link = criarLinkWhatsApp(corretor.whatsapp, criarMensagemInteresse(imoveis))
        const ancora = document.createElement('a')
        ancora.className = 'botao botao-whatsapp botao-largo'
        ancora.href = link
        ancora.target = '_blank'
        ancora.rel = 'noopener noreferrer'
        ancora.textContent = `${nome} (${imoveis.length} ${imoveis.length === 1 ? 'imóvel' : 'imóveis'})`
        listaContatos.appendChild(ancora)
    })

    const contatos = document.getElementById('contatos-carrinho')
    contatos.hidden = grupos.length === 0

    const aviso = document.getElementById('aviso-carrinho')
    if (semContato.length > 0) {
        aviso.textContent = `${semContato.length} ${semContato.length === 1 ? 'imóvel não possui' : 'imóveis não possuem'} WhatsApp válido do corretor responsável.`
        aviso.hidden = false
    } else if (grupos.length === 0) {
        aviso.textContent = 'Nenhum contato de corretor está disponível para os imóveis selecionados.'
        aviso.hidden = false
    }

    if (grupos.length > 0) contatos.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

document.getElementById('btn-limpar-carrinho').addEventListener('click', () => {
    if (!window.confirm('Deseja remover todos os imóveis do carrinho?')) return
    salvarCarrinho([])
})

document.getElementById('btn-finalizar-interesse').addEventListener('click', finalizarInteresse)
window.addEventListener('carrinhoAtualizado', carregarCarrinho)
window.addEventListener('storage', carregarCarrinho)
carregarCarrinho()
