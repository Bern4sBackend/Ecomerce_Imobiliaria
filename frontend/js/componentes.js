const PAGINA_NA_PASTA_HTML = window.location.pathname.replace(/\\/g, '/').includes('/html/')
const PREFIXO_FRONTEND = PAGINA_NA_PASTA_HTML ? '..' : '.'
const IMAGEM_PADRAO = `${PREFIXO_FRONTEND}/img/imovel-placeholder.svg`

function caminhoPagina(nomeArquivo) {
    return PAGINA_NA_PASTA_HTML ? `./${nomeArquivo}` : `./html/${nomeArquivo}`
}
const CHAVE_FAVORITOS = 'imoveisFavoritos'
const CHAVE_CARRINHO = 'imoveisCarrinho'

function obterFavoritos() {
    try {
        const dadosSalvos = JSON.parse(localStorage.getItem(CHAVE_FAVORITOS))

        if (!Array.isArray(dadosSalvos)) {
            return []
        }

        const idsValidos = dadosSalvos
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0)

        return [...new Set(idsValidos)]
    } catch (err) {
        console.error('Não foi possível ler os favoritos:', err)
        return []
    }
}

function salvarFavoritos(ids) {
    try {
        localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify(ids))
        return true
    } catch (err) {
        console.error('Não foi possível salvar os favoritos:', err)
        return false
    }
}

function imovelEstaFavoritado(id) {
    return obterFavoritos().includes(Number(id))
}

function alternarFavorito(id) {
    const idNumero = Number(id)

    if (!Number.isInteger(idNumero) || idNumero <= 0) {
        return false
    }

    const favoritos = obterFavoritos()
    const indice = favoritos.indexOf(idNumero)

    if (indice >= 0) {
        favoritos.splice(indice, 1)
    } else {
        favoritos.push(idNumero)
    }

    salvarFavoritos(favoritos)
    return favoritos.includes(idNumero)
}

function atualizarBotaoFavorito(botao, id, titulo) {
    const favoritado = imovelEstaFavoritado(id)
    const acao = favoritado ? 'Remover dos favoritos' : 'Adicionar aos favoritos'

    botao.classList.toggle('favoritado', favoritado)
    botao.setAttribute('aria-pressed', String(favoritado))
    botao.setAttribute('aria-label', `${acao}: ${titulo || 'imóvel'}`)
    botao.title = acao

    const icone = botao.querySelector('[data-icone-favorito]')
    const texto = botao.querySelector('[data-texto-favorito]')

    if (icone) {
        icone.textContent = favoritado ? '♥' : '♡'
    }

    if (texto) {
        texto.textContent = favoritado ? 'Favoritado' : 'Favoritar'
    }
}

function configurarAcaoFavorito(botao, imovel) {
    atualizarBotaoFavorito(botao, imovel.id, imovel.titulo)

    botao.addEventListener('click', () => {
        alternarFavorito(imovel.id)
        atualizarBotaoFavorito(botao, imovel.id, imovel.titulo)

        window.dispatchEvent(new CustomEvent('favoritosAtualizados', {
            detail: { id: Number(imovel.id) }
        }))
    })
}

function obterCarrinho() {
    try {
        const dadosSalvos = JSON.parse(localStorage.getItem(CHAVE_CARRINHO))

        if (!Array.isArray(dadosSalvos)) return []

        const idsValidos = dadosSalvos
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0)

        return [...new Set(idsValidos)]
    } catch (err) {
        console.error('Não foi possível ler o carrinho:', err)
        return []
    }
}

function salvarCarrinho(ids) {
    try {
        const idsValidos = [...new Set(ids
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0))]
        localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(idsValidos))
        window.dispatchEvent(new CustomEvent('carrinhoAtualizado'))
        return true
    } catch (err) {
        console.error('Não foi possível salvar o carrinho:', err)
        return false
    }
}

function imovelEstaNoCarrinho(id) {
    return obterCarrinho().includes(Number(id))
}

function alternarItemCarrinho(id) {
    const idNumero = Number(id)

    if (!Number.isInteger(idNumero) || idNumero <= 0) return false

    const carrinho = obterCarrinho()
    const indice = carrinho.indexOf(idNumero)

    if (indice >= 0) carrinho.splice(indice, 1)
    else carrinho.push(idNumero)

    salvarCarrinho(carrinho)
    return carrinho.includes(idNumero)
}

function atualizarIndicadorCarrinho() {
    const quantidade = obterCarrinho().length

    document.querySelectorAll('[data-contador-carrinho]').forEach((elemento) => {
        elemento.textContent = String(quantidade)
        elemento.setAttribute('aria-label', quantidade === 1
            ? '1 imóvel no carrinho'
            : `${quantidade} imóveis no carrinho`)
    })
}

function atualizarBotaoCarrinho(botao, id, titulo) {
    const adicionado = imovelEstaNoCarrinho(id)
    botao.classList.toggle('adicionado', adicionado)
    botao.setAttribute('aria-pressed', String(adicionado))
    botao.setAttribute('aria-label', adicionado
        ? `Remover ${titulo || 'imóvel'} do carrinho`
        : `Adicionar ${titulo || 'imóvel'} ao carrinho`)
    botao.textContent = adicionado ? 'Remover do carrinho' : 'Adicionar ao carrinho'
}

function configurarAcaoCarrinho(botao, imovel) {
    atualizarBotaoCarrinho(botao, imovel.id, imovel.titulo)

    botao.addEventListener('click', () => {
        alternarItemCarrinho(imovel.id)
        atualizarBotaoCarrinho(botao, imovel.id, imovel.titulo)
    })
}

function formatarValor(valor) {
    const numero = Number(valor)

    if (!Number.isFinite(numero)) {
        return 'Valor sob consulta'
    }

    return numero.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function formatarStatus(status) {
    const nomes = {
        DISPONIVEL: 'Disponível',
        RESERVADO: 'Reservado',
        VENDIDO: 'Vendido'
    }

    return nomes[status] || status || 'Status não informado'
}

function obterNomeCategoria(imovel) {
    if (imovel.categoriaImovel && imovel.categoriaImovel.nome) {
        return imovel.categoriaImovel.nome
    }

    return 'Sem categoria'
}

function configurarImagem(img, url, titulo) {
    img.src = url || IMAGEM_PADRAO
    img.alt = titulo ? `Imagem do imóvel ${titulo}` : 'Imagem do imóvel'

    img.onerror = () => {
        img.onerror = null
        img.src = IMAGEM_PADRAO
    }
}

function normalizarNumeroWhatsApp(numeroInformado) {
    let numero = String(numeroInformado || '').replace(/\D/g, '')

    if (numero.length === 10 || numero.length === 11) {
        numero = `55${numero}`
    }

    if (!numero.startsWith('55') || (numero.length !== 12 && numero.length !== 13)) {
        return null
    }

    return numero
}

function criarLinkWhatsApp(numeroInformado, mensagem) {
    const numeroConfigurado = typeof WHATSAPP_PRINCIPAL !== 'undefined'
        ? WHATSAPP_PRINCIPAL
        : numeroInformado
    const numero = normalizarNumeroWhatsApp(numeroConfigurado)

    if (!numero) {
        return null
    }

    return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}

function agruparImoveisPorCorretor(imoveis) {
    const numeroPrincipal = normalizarNumeroWhatsApp(
        typeof WHATSAPP_PRINCIPAL !== 'undefined' ? WHATSAPP_PRINCIPAL : ''
    )

    if (numeroPrincipal && imoveis.length > 0) {
        return {
            grupos: [{
                corretor: {
                    id: 'contato-principal',
                    whatsapp: numeroPrincipal,
                    usuarioCorretor: { nome: 'Daniela Jacomelli' }
                },
                imoveis: imoveis.filter(Boolean)
            }],
            semContato: []
        }
    }

    const gruposPorChave = new Map()
    const semContato = []

    imoveis.forEach((imovel) => {
        const corretor = imovel && imovel.corretorImovel
        const numero = corretor && normalizarNumeroWhatsApp(corretor.whatsapp)

        if (!corretor || !numero) {
            semContato.push(imovel)
            return
        }

        const chave = String(corretor.id || numero)

        if (!gruposPorChave.has(chave)) {
            gruposPorChave.set(chave, { corretor: corretor, imoveis: [] })
        }

        gruposPorChave.get(chave).imoveis.push(imovel)
    })

    return {
        grupos: [...gruposPorChave.values()],
        semContato: semContato
    }
}

function obterImagensImovel(imovel) {
    const imagensRelacionadas = Array.isArray(imovel && imovel.imagens)
        ? imovel.imagens
            .slice()
            .sort((a, b) => Number(a.ordem) - Number(b.ordem))
            .map((imagem) => imagem && imagem.url)
            .filter(Boolean)
        : []
    const urls = [...new Set(imagensRelacionadas)]

    if (imovel && imovel.imagem_url) {
        const indiceCapa = urls.indexOf(imovel.imagem_url)
        if (indiceCapa >= 0) urls.splice(indiceCapa, 1)
        urls.unshift(imovel.imagem_url)
    }

    return [...new Set(urls)]
}

function criarCardImovel(imovel, opcoes = {}) {
    const card = document.createElement('article')
    card.className = 'card-imovel'

    const imagemArea = document.createElement('div')
    imagemArea.className = 'card-imagem-area'

    const imagem = document.createElement('img')
    imagem.className = 'card-imagem'
    const imagens = obterImagensImovel(imovel)
    let indiceImagem = 0
    configurarImagem(imagem, imagens[0], imovel.titulo)

    const status = document.createElement('span')
    status.className = `selo-status status-${String(imovel.status || '').toLowerCase()}`
    status.textContent = formatarStatus(imovel.status)

    imagemArea.append(imagem, status)

    if (imovel.video && imovel.video.url) {
        const seloVideo = document.createElement('span')
        seloVideo.className = 'selo-video-card'
        seloVideo.textContent = 'Com vídeo'
        imagemArea.appendChild(seloVideo)
    }

    if (imagens.length > 1) {
        const anterior = document.createElement('button')
        anterior.type = 'button'
        anterior.className = 'controle-carrossel-card anterior'
        anterior.textContent = 'Ant.'
        anterior.setAttribute('aria-label', `Ver foto anterior de ${imovel.titulo || 'imóvel'}`)

        const proxima = document.createElement('button')
        proxima.type = 'button'
        proxima.className = 'controle-carrossel-card proxima'
        proxima.textContent = 'Próx.'
        proxima.setAttribute('aria-label', `Ver próxima foto de ${imovel.titulo || 'imóvel'}`)

        const contador = document.createElement('span')
        contador.className = 'contador-carrossel-card'

        const atualizarImagem = () => {
            configurarImagem(imagem, imagens[indiceImagem], `${imovel.titulo || 'Imóvel'} — foto ${indiceImagem + 1}`)
            contador.textContent = `${indiceImagem + 1}/${imagens.length}`
        }

        anterior.addEventListener('click', (event) => {
            event.stopPropagation()
            indiceImagem = (indiceImagem - 1 + imagens.length) % imagens.length
            atualizarImagem()
        })
        proxima.addEventListener('click', (event) => {
            event.stopPropagation()
            indiceImagem = (indiceImagem + 1) % imagens.length
            atualizarImagem()
        })

        atualizarImagem()
        imagemArea.append(anterior, proxima, contador)
    }

    if (opcoes.selecionavel) {
        const botaoSelecao = document.createElement('button')
        botaoSelecao.className = 'botao-selecionar-card'
        botaoSelecao.type = 'button'

        const atualizarSelecao = (selecionado) => {
            botaoSelecao.classList.toggle('selecionado', selecionado)
            botaoSelecao.setAttribute('aria-pressed', String(selecionado))
            botaoSelecao.textContent = selecionado ? '✓ Selecionado' : '+ Selecionar'
        }

        atualizarSelecao(Boolean(opcoes.selecionado))
        botaoSelecao.addEventListener('click', () => {
            const selecionado = botaoSelecao.getAttribute('aria-pressed') !== 'true'
            atualizarSelecao(selecionado)

            if (typeof opcoes.aoSelecionar === 'function') {
                opcoes.aoSelecionar(imovel, selecionado)
            }
        })

        imagemArea.appendChild(botaoSelecao)
    } else {
        const favorito = document.createElement('button')
        favorito.className = 'botao-favorito-card'
        favorito.type = 'button'
        favorito.innerHTML = '<span data-icone-favorito aria-hidden="true">♡</span>'
        configurarAcaoFavorito(favorito, imovel)
        imagemArea.appendChild(favorito)
    }

    const corpo = document.createElement('div')
    corpo.className = 'card-corpo'

    const categoria = document.createElement('span')
    categoria.className = 'card-categoria'
    categoria.textContent = obterNomeCategoria(imovel)

    const titulo = document.createElement('h3')
    titulo.textContent = imovel.titulo || 'Imóvel sem título'

    const localizacao = document.createElement('p')
    localizacao.className = 'card-localizacao'
    localizacao.textContent = [imovel.bairro, imovel.cidade].filter(Boolean).join(' — ') || 'Localização não informada'

    const caracteristicas = document.createElement('div')
    caracteristicas.className = 'card-caracteristicas'

    const quartos = document.createElement('span')
    quartos.textContent = `${imovel.quartos ?? 0} quarto(s)`

    const area = document.createElement('span')
    area.textContent = `${Number(imovel.area_m2 || 0).toLocaleString('pt-BR')} m²`

    caracteristicas.append(quartos, area)

    const rodape = document.createElement('div')
    rodape.className = 'card-rodape'

    const valor = document.createElement('strong')
    valor.textContent = formatarValor(imovel.valor)

    const link = document.createElement('a')
    link.className = 'botao botao-azul'
    link.href = `${caminhoPagina('detalhes.html')}?id=${encodeURIComponent(imovel.id)}`
    link.textContent = 'Ver detalhes'
    link.setAttribute('aria-label', `Ver detalhes de ${imovel.titulo || 'imóvel'}`)

    const acoes = document.createElement('div')
    acoes.className = 'card-acoes'

    acoes.appendChild(link)

    if (!opcoes.selecionavel) {
        const botaoCarrinho = document.createElement('button')
        botaoCarrinho.className = 'botao botao-carrinho-card'
        botaoCarrinho.type = 'button'
        configurarAcaoCarrinho(botaoCarrinho, imovel)
        acoes.appendChild(botaoCarrinho)
    }

    rodape.append(valor, acoes)
    corpo.append(categoria, titulo, localizacao, caracteristicas, rodape)
    card.append(imagemArea, corpo)

    return card
}

window.addEventListener('carrinhoAtualizado', atualizarIndicadorCarrinho)
window.addEventListener('storage', atualizarIndicadorCarrinho)

function configurarLinksRodape() {
    const conteudoRodape = document.querySelector('.rodape-conteudo')

    if (!conteudoRodape || conteudoRodape.querySelector('.rodape-links')) {
        return
    }

    const navegacao = document.createElement('nav')
    navegacao.className = 'rodape-links'
    navegacao.setAttribute('aria-label', 'Informacoes legais e contato')

    const privacidade = document.createElement('a')
    privacidade.href = caminhoPagina('privacidade.html')
    privacidade.textContent = 'Privacidade'

    const termos = document.createElement('a')
    termos.href = caminhoPagina('termos.html')
    termos.textContent = 'Termos de uso'

    const whatsapp = document.createElement('a')
    whatsapp.href = criarLinkWhatsApp(WHATSAPP_PRINCIPAL, 'Ola! Gostaria de falar sobre os imoveis anunciados no site.')
    whatsapp.target = '_blank'
    whatsapp.rel = 'noopener noreferrer'
    whatsapp.textContent = 'WhatsApp'

    navegacao.append(privacidade, termos, whatsapp)
    conteudoRodape.appendChild(navegacao)
}

atualizarIndicadorCarrinho()
configurarLinksRodape()
