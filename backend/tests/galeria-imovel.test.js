const test = require('node:test')
const assert = require('node:assert/strict')

const {
    MAXIMO_IMAGENS_IMOVEL,
    normalizarGaleriaImovel,
    normalizarVideoImovel
} = require('../utils/galeria-imovel')

test('normaliza a galeria, remove duplicatas e preserva a ordem da capa', () => {
    const resultado = normalizarGaleriaImovel({
        imagens: [
            ' https://example.com/capa.jpg ',
            'https://example.com/sala.jpg',
            'https://example.com/capa.jpg'
        ]
    })

    assert.equal(resultado.erro, null)
    assert.deepEqual(resultado.urls, [
        'https://example.com/capa.jpg',
        'https://example.com/sala.jpg'
    ])
})

test('mantem compatibilidade com a imagem unica anterior', () => {
    const resultado = normalizarGaleriaImovel({ imagem_url: 'https://example.com/imovel.webp' })

    assert.equal(resultado.informada, true)
    assert.deepEqual(resultado.urls, ['https://example.com/imovel.webp'])
})

test('rejeita galerias invalidas ou acima do limite', () => {
    assert.ok(normalizarGaleriaImovel({ imagens: 'foto.jpg' }).erro)
    assert.ok(normalizarGaleriaImovel({ imagens: ['javascript:alert(1)'] }).erro)
    assert.ok(normalizarGaleriaImovel({
        imagens: Array.from({ length: MAXIMO_IMAGENS_IMOVEL + 1 }, (_, indice) => {
            return `https://example.com/${indice}.jpg`
        })
    }).erro)
})

test('normaliza, remove e valida o video do imovel', () => {
    assert.deepEqual(normalizarVideoImovel({}), { informado: false, url: null, erro: null })
    assert.deepEqual(normalizarVideoImovel({ video_url: null }), { informado: true, url: null, erro: null })
    assert.equal(normalizarVideoImovel({ video_url: ' https://example.com/tour.mp4 ' }).url, 'https://example.com/tour.mp4')
    assert.ok(normalizarVideoImovel({ video_url: 'javascript:alert(1)' }).erro)
})
