const statusDetalhes = document.getElementById('status-detalhes')
const detalhesImovel = document.getElementById('detalhes-imovel')

function configurarWhatsApp(imovel) {
    const botaoWhatsApp = document.getElementById('btn-whatsapp')
    const avisoWhatsApp = document.getElementById('aviso-whatsapp')
    const corretor = imovel.corretorImovel
    const mensagem = `Olá! Tenho interesse no imóvel "${imovel.titulo}" e gostaria de receber mais informações. ${window.location.href}`
    const linkWhatsApp = criarLinkWhatsApp(corretor && corretor.whatsapp, mensagem)

    if (!linkWhatsApp) {
        botaoWhatsApp.hidden = true
        botaoWhatsApp.removeAttribute('href')
        avisoWhatsApp.textContent = 'O contato por WhatsApp não está disponível para este imóvel.'
        avisoWhatsApp.hidden = false
        return
    }

    botaoWhatsApp.href = linkWhatsApp
    botaoWhatsApp.hidden = false
    avisoWhatsApp.hidden = true
}

function preencherDetalhes(imovel) {
    const imagem = document.getElementById('detalhes-imagem')
    configurarImagem(imagem, imovel.imagem_url, imovel.titulo)

    const status = document.getElementById('detalhes-status')
    status.textContent = formatarStatus(imovel.status)
    status.className = `selo-status status-${String(imovel.status || '').toLowerCase()}`

    document.getElementById('detalhes-categoria').textContent = obterNomeCategoria(imovel)
    document.getElementById('detalhes-titulo').textContent = imovel.titulo || 'Imóvel sem título'
    document.getElementById('detalhes-localizacao').textContent = [imovel.bairro, imovel.cidade].filter(Boolean).join(' — ')
    document.getElementById('detalhes-valor').textContent = formatarValor(imovel.valor)
    document.getElementById('detalhes-quartos').textContent = imovel.quartos ?? 0
    document.getElementById('detalhes-banheiros').textContent = imovel.banheiros ?? 0
    document.getElementById('detalhes-area').textContent = `${Number(imovel.area_m2 || 0).toLocaleString('pt-BR')} m²`
    document.getElementById('detalhes-descricao').textContent = imovel.descricao || 'Descrição não informada.'
    document.getElementById('detalhes-endereco').textContent = [
        imovel.rua,
        imovel.bairro,
        imovel.cidade,
        imovel.cep ? `CEP ${imovel.cep}` : null
    ].filter(Boolean).join(', ')

    const corretor = imovel.corretorImovel
    const usuarioCorretor = corretor && corretor.usuarioCorretor

    if (corretor) {
        const nomeCorretor = usuarioCorretor && usuarioCorretor.nome
            ? usuarioCorretor.nome
            : 'Corretor responsável'
        const creci = corretor.creci ? `CRECI ${corretor.creci}` : ''

        document.getElementById('detalhes-corretor').textContent = [nomeCorretor, creci].filter(Boolean).join(' — ')
        document.getElementById('bloco-corretor').hidden = false
    }

    const botaoFavorito = document.getElementById('btn-favorito-detalhes')
    configurarAcaoFavorito(botaoFavorito, imovel)
    configurarAcaoCarrinho(document.getElementById('btn-carrinho-detalhes'), imovel)
    configurarWhatsApp(imovel)

    detalhesImovel.hidden = false
    statusDetalhes.textContent = ''
}

async function carregarDetalhes() {
    const parametros = new URLSearchParams(window.location.search)
    const id = parametros.get('id')

    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
        statusDetalhes.textContent = 'O imóvel informado é inválido.'
        statusDetalhes.className = 'mensagem-status mensagem-erro'
        return
    }

    try {
        const resposta = await fetch(`${API_URL}/imoveis/${encodeURIComponent(id)}`)
        const dados = await resposta.json()

        if (!resposta.ok) {
            throw new Error(dados.message || 'Não foi possível carregar o imóvel.')
        }

        preencherDetalhes(dados)
    } catch (err) {
        console.error('Erro ao carregar detalhes:', err)
        statusDetalhes.textContent = err.message
        statusDetalhes.className = 'mensagem-status mensagem-erro'
    }
}

carregarDetalhes()
