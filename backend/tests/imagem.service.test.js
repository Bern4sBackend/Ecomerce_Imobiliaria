const test = require('node:test')
const assert = require('node:assert/strict')
const sharp = require('sharp')

const {
    converterImagem,
    validarChave,
    extrairChaveDaUrl,
    ehArquivoHeic,
    detectarFormatoVideo,
    validarChaveVideo,
    extrairChaveVideoDaUrl
} = require('../services/imagem.service')

test('converte uma imagem para WebP e limita suas dimensoes', async () => {
    const entrada = await sharp({
        create: {
            width: 2400,
            height: 1200,
            channels: 3,
            background: '#0a2239'
        }
    }).png().toBuffer()

    const saida = await converterImagem(entrada)
    const metadados = await sharp(saida).metadata()

    assert.equal(metadados.format, 'webp')
    assert.equal(metadados.width, 2000)
    assert.equal(metadados.height, 1000)
})

test('aceita apenas chaves de imagens geradas pelo sistema', () => {
    const chave = 'imovel-123e4567-e89b-12d3-a456-426614174000.webp'

    assert.equal(validarChave(chave), chave)
    assert.equal(validarChave('../segredo.txt'), null)
    assert.equal(validarChave('imagem.jpg'), null)
})

test('extrai a chave apenas de URLs internas de imagem', () => {
    const chave = 'imovel-123e4567-e89b-12d3-a456-426614174000.webp'
    const urlAnterior = process.env.PUBLIC_API_URL
    process.env.PUBLIC_API_URL = 'https://api.example.com'

    try {
        assert.equal(
            extrairChaveDaUrl(`https://api.example.com/imagens/${chave}`),
            chave
        )
        assert.equal(extrairChaveDaUrl(`https://site-externo.com/imagens/${chave}`), null)
        assert.equal(extrairChaveDaUrl('https://example.com/foto.webp'), null)
    } finally {
        if (urlAnterior === undefined) delete process.env.PUBLIC_API_URL
        else process.env.PUBLIC_API_URL = urlAnterior
    }
})

test('identifica fotos HEIC pelo nome, MIME ou assinatura do arquivo', () => {
    const assinaturaHeic = Buffer.from('00000018667479706865696300000000', 'hex')

    assert.equal(ehArquivoHeic(Buffer.alloc(0), { nomeOriginal: 'foto.HEIC' }), true)
    assert.equal(ehArquivoHeic(Buffer.alloc(0), { mimeType: 'image/heif' }), true)
    assert.equal(ehArquivoHeic(assinaturaHeic), true)
    assert.equal(ehArquivoHeic(Buffer.from('imagem comum'), { nomeOriginal: 'foto.jpg' }), false)
})

test('aceita somente formatos e chaves de video conhecidos', () => {
    const mp4 = Buffer.alloc(16)
    mp4.write('ftyp', 4, 'ascii')
    const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0])

    assert.deepEqual(detectarFormatoVideo(mp4, { nomeOriginal: 'tour.mp4' }), {
        extensao: 'mp4',
        contentType: 'video/mp4'
    })
    assert.deepEqual(detectarFormatoVideo(webm, { mimeType: 'video/webm' }), {
        extensao: 'webm',
        contentType: 'video/webm'
    })
    assert.equal(detectarFormatoVideo(Buffer.from('nao e video'), { nomeOriginal: 'video.mp4' }), null)
    assert.ok(validarChaveVideo('imovel-video-123e4567-e89b-12d3-a456-426614174000.mp4'))
    assert.equal(validarChaveVideo('../video.mp4'), null)
})

test('extrai video somente da URL interna da API', () => {
    const chave = 'imovel-video-123e4567-e89b-12d3-a456-426614174000.mp4'
    const urlAnterior = process.env.PUBLIC_API_URL
    process.env.PUBLIC_API_URL = 'https://api.example.com'

    try {
        assert.equal(extrairChaveVideoDaUrl(`https://api.example.com/videos/${chave}`), chave)
        assert.equal(extrairChaveVideoDaUrl(`https://externo.example.com/videos/${chave}`), null)
    } finally {
        if (urlAnterior === undefined) delete process.env.PUBLIC_API_URL
        else process.env.PUBLIC_API_URL = urlAnterior
    }
})
