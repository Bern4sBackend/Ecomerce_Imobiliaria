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

function configurarGaleria(imovel) {
    const imagens = obterImagensImovel(imovel)
    const midias = imagens.map((url) => ({ tipo: 'imagem', url }))
    if (imovel.video && imovel.video.url) {
        midias.push({ tipo: 'video', url: imovel.video.url })
    }
    const imagemPrincipal = document.getElementById('detalhes-imagem')
    const videoPrincipal = document.getElementById('detalhes-video')
    const anterior = document.getElementById('foto-anterior')
    const proxima = document.getElementById('foto-proxima')
    const contador = document.getElementById('contador-fotos')
    const miniaturas = document.getElementById('miniaturas-detalhes')
    let indiceAtual = 0

    if (midias.length === 0) {
        configurarImagem(imagemPrincipal, null, imovel.titulo)
        imagemPrincipal.hidden = false
        videoPrincipal.hidden = true
        anterior.hidden = true
        proxima.hidden = true
        contador.hidden = true
        miniaturas.hidden = true
        return
    }

    const botoesMiniatura = []
    const exibirMidia = (indice) => {
        indiceAtual = (indice + midias.length) % midias.length
        const midia = midias[indiceAtual]

        if (midia.tipo === 'video') {
            imagemPrincipal.hidden = true
            videoPrincipal.hidden = false
            if (videoPrincipal.src !== midia.url) {
                videoPrincipal.src = midia.url
                videoPrincipal.load()
            }
        } else {
            videoPrincipal.pause()
            videoPrincipal.hidden = true
            imagemPrincipal.hidden = false
            configurarImagem(
                imagemPrincipal,
                midia.url,
                `${imovel.titulo || 'Imóvel'} — foto ${indiceAtual + 1}`
            )
        }

        contador.textContent = `${indiceAtual + 1} de ${midias.length}`
        botoesMiniatura.forEach((botao, posicao) => {
            const selecionada = posicao === indiceAtual
            botao.classList.toggle('selecionada', selecionada)
            botao.setAttribute('aria-current', selecionada ? 'true' : 'false')
        })
    }

    miniaturas.innerHTML = ''
    midias.forEach((midia, indice) => {
        const botao = document.createElement('button')
        botao.type = 'button'
        botao.className = 'miniatura-detalhes'
        botao.setAttribute(
            'aria-label',
            `Mostrar ${midia.tipo === 'video' ? 'vídeo' : 'foto'} ${indice + 1} de ${imovel.titulo || 'imóvel'}`
        )

        if (midia.tipo === 'video') {
            const identificacaoVideo = document.createElement('span')
            identificacaoVideo.className = 'miniatura-video'
            identificacaoVideo.textContent = 'Vídeo'
            botao.appendChild(identificacaoVideo)
        } else {
            const miniatura = document.createElement('img')
            configurarImagem(miniatura, midia.url, `Miniatura da foto ${indice + 1}`)
            botao.appendChild(miniatura)
        }

        botao.addEventListener('click', () => exibirMidia(indice))
        botoesMiniatura.push(botao)
        miniaturas.appendChild(botao)
    })

    const possuiVarias = midias.length > 1
    anterior.hidden = !possuiVarias
    proxima.hidden = !possuiVarias
    contador.hidden = !possuiVarias
    miniaturas.hidden = !possuiVarias
    anterior.onclick = () => exibirMidia(indiceAtual - 1)
    proxima.onclick = () => exibirMidia(indiceAtual + 1)
    exibirMidia(0)
}

function preencherDetalhes(imovel) {
    configurarGaleria(imovel)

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
