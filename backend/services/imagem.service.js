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
        const erro = new Error('Armazenamento de imagens ainda nao foi configurado.')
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

module.exports = {
    converterImagem,
    salvarImagem,
    gerarUrlTemporaria,
    removerImagem,
    removerImagemPorUrl,
    validarChave,
    extrairChaveDaUrl,
    ehArquivoHeic
}
