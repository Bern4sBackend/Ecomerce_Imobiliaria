const crypto = require('crypto')
const sharp = require('sharp')
const converterHeic = require('heic-convert')
const {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand
} = require('@aws-sdk/client-s3')
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')

const CHAVE_IMAGEM = /^imovel-[a-f0-9-]{36}\.webp$/
const CHAVE_VIDEO = /^imovel-video-[a-f0-9-]{36}\.(mp4|webm|mov)$/
let clienteS3 = null

function configuracaoBucket() {
    const configuracao = {
        endpoint: String(process.env.AWS_ENDPOINT_URL || '').trim(),
        accessKeyId: String(process.env.AWS_ACCESS_KEY_ID || '').trim(),
        secretAccessKey: String(process.env.AWS_SECRET_ACCESS_KEY || '').trim(),
        bucket: String(process.env.AWS_S3_BUCKET_NAME || '').trim(),
        region: String(process.env.AWS_DEFAULT_REGION || 'auto').trim(),
        estiloUrl: String(process.env.AWS_S3_URL_STYLE || 'virtual').trim().toLowerCase()
    }

    const completa = configuracao.endpoint && configuracao.accessKeyId &&
        configuracao.secretAccessKey && configuracao.bucket

    if (!completa) {
        const erro = new Error('Armazenamento de midias ainda nao foi configurado.')
        erro.codigo = 'BUCKET_NAO_CONFIGURADO'
        throw erro
    }

    return configuracao
}

function obterClienteS3() {
    const configuracao = configuracaoBucket()

    if (!clienteS3) {
        clienteS3 = new S3Client({
            endpoint: configuracao.endpoint,
            region: configuracao.region,
            forcePathStyle: configuracao.estiloUrl !== 'virtual',
            credentials: {
                accessKeyId: configuracao.accessKeyId,
                secretAccessKey: configuracao.secretAccessKey
            }
        })
    }

    return { cliente: clienteS3, configuracao }
}

function validarChave(chaveInformada) {
    const chave = String(chaveInformada || '').trim()
    return CHAVE_IMAGEM.test(chave) ? chave : null
}

function validarChaveVideo(chaveInformada) {
    const chave = String(chaveInformada || '').trim()
    return CHAVE_VIDEO.test(chave) ? chave : null
}

function ehArquivoHeic(buffer, informacoes = {}) {
    const nome = String(informacoes.nomeOriginal || '').toLowerCase()
    const mimeType = String(informacoes.mimeType || '').toLowerCase()
    const cabecalho = Buffer.isBuffer(buffer) ? buffer.subarray(0, 32).toString('ascii') : ''

    return /\.(heic|heif)$/.test(nome) ||
        ['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence'].includes(mimeType) ||
        /ftyp(?:heic|heix|hevc|hevx)/.test(cabecalho)
}

async function converterImagem(buffer, informacoes = {}) {
    try {
        let entrada = buffer

        if (ehArquivoHeic(buffer, informacoes)) {
            entrada = await converterHeic({
                buffer,
                format: 'JPEG',
                quality: 0.95
            })
        }

        const metadados = await sharp(entrada, {
            failOn: 'error',
            limitInputPixels: 40_000_000,
            animated: false
        }).metadata()

        if (!metadados.width || !metadados.height) {
            throw new Error('O arquivo enviado nao possui uma imagem valida.')
        }

        return sharp(entrada, {
            failOn: 'error',
            limitInputPixels: 40_000_000,
            animated: false
        })
            .rotate()
            .resize({
                width: 2000,
                height: 2000,
                fit: 'inside',
                withoutEnlargement: true
            })
            .webp({ quality: 82, effort: 4 })
            .toBuffer()
    } catch (erroOriginal) {
        const erro = new Error('O arquivo enviado nao possui uma imagem valida.')
        erro.codigo = 'IMAGEM_INVALIDA'
        erro.cause = erroOriginal
        throw erro
    }
}

async function salvarImagem(buffer, informacoes = {}) {
    const { cliente, configuracao } = obterClienteS3()
    const conteudo = await converterImagem(buffer, informacoes)
    const chave = `imovel-${crypto.randomUUID()}.webp`

    await cliente.send(new PutObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave,
        Body: conteudo,
        ContentType: 'image/webp',
        ContentDisposition: 'inline',
        CacheControl: 'public, max-age=31536000, immutable'
    }))

    return chave
}

function detectarFormatoVideo(buffer, informacoes = {}) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null

    const nome = String(informacoes.nomeOriginal || '').toLowerCase()
    const mimeType = String(informacoes.mimeType || '').toLowerCase()
    const declaradoComoVideo = mimeType.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(nome)
    const assinaturaWebm = buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    const assinaturaFtyp = buffer.subarray(4, 8).toString('ascii') === 'ftyp'
    const marcaFtyp = buffer.subarray(8, 12).toString('ascii').toLowerCase()
    const marcaDeImagem = ['avif', 'avis', 'heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(marcaFtyp)

    if (assinaturaWebm && declaradoComoVideo && (mimeType === 'video/webm' || nome.endsWith('.webm'))) {
        return { extensao: 'webm', contentType: 'video/webm' }
    }

    if (assinaturaFtyp && declaradoComoVideo && !marcaDeImagem) {
        const quickTime = mimeType === 'video/quicktime' || nome.endsWith('.mov')
        return quickTime
            ? { extensao: 'mov', contentType: 'video/quicktime' }
            : { extensao: 'mp4', contentType: 'video/mp4' }
    }

    return null
}

async function salvarVideo(buffer, informacoes = {}) {
    const formato = detectarFormatoVideo(buffer, informacoes)

    if (!formato) {
        const erro = new Error('O arquivo enviado nao possui um video valido.')
        erro.codigo = 'VIDEO_INVALIDO'
        throw erro
    }

    const { cliente, configuracao } = obterClienteS3()
    const chave = `imovel-video-${crypto.randomUUID()}.${formato.extensao}`

    await cliente.send(new PutObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave,
        Body: buffer,
        ContentType: formato.contentType,
        ContentDisposition: 'inline',
        CacheControl: 'public, max-age=31536000, immutable'
    }))

    return chave
}

async function gerarUrlTemporaria(chaveInformada) {
    const chave = validarChave(chaveInformada)

    if (!chave) {
        const erro = new Error('Imagem nao encontrada.')
        erro.codigo = 'CHAVE_INVALIDA'
        throw erro
    }

    const { cliente, configuracao } = obterClienteS3()
    return getSignedUrl(cliente, new GetObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave
    }), { expiresIn: 60 * 60 })
}

async function gerarUrlTemporariaVideo(chaveInformada) {
    const chave = validarChaveVideo(chaveInformada)

    if (!chave) {
        const erro = new Error('Video nao encontrado.')
        erro.codigo = 'CHAVE_INVALIDA'
        throw erro
    }

    const { cliente, configuracao } = obterClienteS3()
    return getSignedUrl(cliente, new GetObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave
    }), { expiresIn: 60 * 60 })
}

async function removerImagem(chaveInformada) {
    const chave = validarChave(chaveInformada)

    if (!chave) {
        return false
    }

    const { cliente, configuracao } = obterClienteS3()
    await cliente.send(new DeleteObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave
    }))
    return true
}

async function removerVideo(chaveInformada) {
    const chave = validarChaveVideo(chaveInformada)
    if (!chave) return false

    const { cliente, configuracao } = obterClienteS3()
    await cliente.send(new DeleteObjectCommand({
        Bucket: configuracao.bucket,
        Key: chave
    }))
    return true
}

function extrairChaveDaUrl(urlInformada) {
    if (!urlInformada) return null

    try {
        const url = new URL(String(urlInformada))
        const hostsPermitidos = new Set()

        for (const valor of [process.env.PUBLIC_API_URL, process.env.RAILWAY_PUBLIC_DOMAIN]) {
            if (!valor) continue

            try {
                const urlConfigurada = new URL(/^https?:\/\//i.test(valor) ? valor : `https://${valor}`)
                hostsPermitidos.add(urlConfigurada.host.toLowerCase())
            } catch (err) {
                // Ignora uma configuracao opcional malformada sem apagar arquivos externos.
            }
        }

        if (process.env.NODE_ENV !== 'production') {
            hostsPermitidos.add('localhost:3000')
            hostsPermitidos.add('127.0.0.1:3000')
        }

        if (!hostsPermitidos.has(url.host.toLowerCase())) {
            return null
        }

        const correspondencia = url.pathname.match(/^\/imagens\/(imovel-[a-f0-9-]{36}\.webp)$/)
        return correspondencia ? validarChave(correspondencia[1]) : null
    } catch (err) {
        return null
    }
}

async function removerImagemPorUrl(urlInformada) {
    const chave = extrairChaveDaUrl(urlInformada)
    return chave ? removerImagem(chave) : false
}

function extrairChaveVideoDaUrl(urlInformada) {
    if (!urlInformada) return null

    try {
        const url = new URL(String(urlInformada))
        const hostsPermitidos = new Set()

        for (const valor of [process.env.PUBLIC_API_URL, process.env.RAILWAY_PUBLIC_DOMAIN]) {
            if (!valor) continue

            try {
                const configurada = new URL(/^https?:\/\//i.test(valor) ? valor : `https://${valor}`)
                hostsPermitidos.add(configurada.host.toLowerCase())
            } catch (err) {
                // Nao remove arquivos quando a origem opcional estiver malformada.
            }
        }

        if (process.env.NODE_ENV !== 'production') {
            hostsPermitidos.add('localhost:3000')
            hostsPermitidos.add('127.0.0.1:3000')
        }

        if (!hostsPermitidos.has(url.host.toLowerCase())) return null

        const correspondencia = url.pathname.match(/^\/videos\/(imovel-video-[a-f0-9-]{36}\.(?:mp4|webm|mov))$/)
        return correspondencia ? validarChaveVideo(correspondencia[1]) : null
    } catch (err) {
        return null
    }
}

async function removerVideoPorUrl(urlInformada) {
    const chave = extrairChaveVideoDaUrl(urlInformada)
    return chave ? removerVideo(chave) : false
}

module.exports = {
    converterImagem,
    salvarImagem,
    gerarUrlTemporaria,
    removerImagem,
    removerImagemPorUrl,
    validarChave,
    extrairChaveDaUrl,
    ehArquivoHeic,
    detectarFormatoVideo,
    salvarVideo,
    gerarUrlTemporariaVideo,
    removerVideo,
    removerVideoPorUrl,
    validarChaveVideo,
    extrairChaveVideoDaUrl
}
