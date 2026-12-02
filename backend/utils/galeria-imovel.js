const { validarUrlHttp } = require('./validacoes')

const MAXIMO_IMAGENS_IMOVEL = 12

function normalizarGaleriaImovel(valores = {}) {
    const possuiGaleria = Object.prototype.hasOwnProperty.call(valores, 'imagens')
    const possuiImagemLegada = Object.prototype.hasOwnProperty.call(valores, 'imagem_url')

    if (!possuiGaleria && !possuiImagemLegada) {
        return { informada: false, urls: [], erro: null }
    }

    if (possuiGaleria && !Array.isArray(valores.imagens)) {
        return { informada: true, urls: [], erro: 'A galeria de imagens deve ser uma lista.' }
    }

    const recebidas = possuiGaleria
        ? valores.imagens
        : (valores.imagem_url ? [valores.imagem_url] : [])

    if (recebidas.length > MAXIMO_IMAGENS_IMOVEL) {
        return {
            informada: true,
            urls: [],
            erro: `Cada imóvel pode possuir no máximo ${MAXIMO_IMAGENS_IMOVEL} imagens.`
        }
    }

    const urls = []

    for (const valor of recebidas) {
        if (typeof valor !== 'string') {
            return { informada: true, urls: [], erro: 'Todas as imagens devem possuir uma URL válida.' }
        }

        const url = valor.trim()

        if (!url || !validarUrlHttp(url, 500)) {
            return { informada: true, urls: [], erro: 'Todas as imagens devem possuir uma URL HTTP ou HTTPS válida.' }
        }

        if (!urls.includes(url)) {
            urls.push(url)
        }
    }

    return { informada: true, urls, erro: null }
}

function normalizarVideoImovel(valores = {}) {
    if (!Object.prototype.hasOwnProperty.call(valores, 'video_url')) {
        return { informado: false, url: null, erro: null }
    }

    if (valores.video_url === null || valores.video_url === '') {
        return { informado: true, url: null, erro: null }
    }

    if (typeof valores.video_url !== 'string') {
        return { informado: true, url: null, erro: 'O vídeo deve possuir uma URL válida.' }
    }

    const url = valores.video_url.trim()
    if (!validarUrlHttp(url, 500)) {
        return { informado: true, url: null, erro: 'O vídeo deve possuir uma URL HTTP ou HTTPS válida.' }
    }

    return { informado: true, url, erro: null }
}

module.exports = {
    MAXIMO_IMAGENS_IMOVEL,
    normalizarGaleriaImovel,
    normalizarVideoImovel
}
