const statusSelecao = document.getElementById('status-selecao')
const resumoSelecao = document.getElementById('selecao-resumo')
const cabecalhoResultados = document.getElementById('cabecalho-resultados-selecao')
const listaSelecao = document.getElementById('lista-selecao')
const quantidadeSelecao = document.getElementById('quantidade-selecao')

function exibirCorretor(selecao) {
    const corretor = selecao.corretorSelecao
    const usuario = corretor && corretor.usuarioCorretor
    const nome = usuario && usuario.nome ? usuario.nome : 'Corretor responsável'
    const creci = corretor && corretor.creci ? `CRECI ${corretor.creci}` : ''

    document.getElementById('selecao-corretor').textContent = [nome, creci].filter(Boolean).join(' — ')

    const botaoWhatsApp = document.getElementById('btn-whatsapp-selecao')
    const avisoWhatsApp = document.getElementById('aviso-whatsapp-selecao')
    const mensagem = `Olá! Recebi a seleção ${selecao.codigo} e gostaria de conversar sobre os imóveis. ${window.location.href}`
    const linkWhatsApp = criarLinkWhatsApp(corretor && corretor.whatsapp, mensagem)

    if (!linkWhatsApp) {
        botaoWhatsApp.hidden = true
        avisoWhatsApp.textContent = 'O contato por WhatsApp não está disponível para esta seleção.'
        avisoWhatsApp.hidden = false
        return
    }

    botaoWhatsApp.href = linkWhatsApp
    botaoWhatsApp.hidden = false
    avisoWhatsApp.hidden = true
}

function exibirSelecao(selecao) {
    const imoveis = Array.isArray(selecao.imoveisSelecao)
        ? selecao.imoveisSelecao
        : []

    document.getElementById('selecao-codigo').textContent = `Seleção ${selecao.codigo}`
    quantidadeSelecao.textContent = imoveis.length === 1
        ? '1 imóvel'
        : `${imoveis.length} imóveis`

    listaSelecao.innerHTML = ''
    imoveis.forEach((imovel) => {
        listaSelecao.appendChild(criarCardImovel(imovel))
    })

    exibirCorretor(selecao)
    resumoSelecao.hidden = false
    cabecalhoResultados.hidden = false
    statusSelecao.textContent = ''
    statusSelecao.hidden = true
}

async function carregarSelecao() {
    const parametros = new URLSearchParams(window.location.search)
    const codigo = String(parametros.get('codigo') || '').trim().toUpperCase()

    if (!/^[A-Z0-9]{6}$/.test(codigo)) {
        statusSelecao.hidden = false
        statusSelecao.textContent = 'O código informado para a seleção é inválido.'
        statusSelecao.className = 'mensagem-status mensagem-erro'
        return
    }

    try {
        const resposta = await fetch(`${API_URL}/selecoes/${encodeURIComponent(codigo)}`)
        const dados = await resposta.json()

        if (!resposta.ok) {
            throw new Error(dados.message || 'Não foi possível carregar a seleção.')
        }

        exibirSelecao(dados)
    } catch (err) {
        console.error('Erro ao carregar seleção:', err)
        statusSelecao.hidden = false
        statusSelecao.textContent = err.message
        statusSelecao.className = 'mensagem-status mensagem-erro'
    }
}

carregarSelecao()
