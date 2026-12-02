const test = require('node:test')
const assert = require('node:assert/strict')

const {
    validarEmail,
    validarCpf,
    normalizarTelefoneBrasil,
    validarUrlHttp
} = require('../utils/validacoes')

test('valida e-mails bem formados e rejeita entradas invalidas', () => {
    assert.equal(validarEmail('cliente@example.com'), true)
    assert.equal(validarEmail('cliente-sem-dominio'), false)
    assert.equal(validarEmail('cliente @example.com'), false)
})

test('valida CPF e rejeita sequencias repetidas', () => {
    assert.equal(validarCpf('390.533.447-05'), true)
    assert.equal(validarCpf('111.111.111-11'), false)
    assert.equal(validarCpf('390.533.447-00'), false)
})

test('normaliza telefones brasileiros nacionais e com DDI', () => {
    assert.equal(normalizarTelefoneBrasil('(47) 99909-4047'), '47999094047')
    assert.equal(normalizarTelefoneBrasil('+55 47 99909-4047'), '5547999094047')
    assert.equal(normalizarTelefoneBrasil('123'), null)
})

test('aceita apenas URLs HTTP ou HTTPS dentro do limite', () => {
    assert.equal(validarUrlHttp('https://example.com/imovel.jpg'), true)
    assert.equal(validarUrlHttp('http://example.com/imovel.jpg'), true)
    assert.equal(validarUrlHttp('javascript:alert(1)'), false)
    assert.equal(validarUrlHttp('texto sem url'), false)
    assert.equal(validarUrlHttp(`https://example.com/${'a'.repeat(500)}`), false)
})
