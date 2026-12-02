const test = require('node:test')
const assert = require('node:assert/strict')

const {
    dataIsoValida,
    montarDadosLead
} = require('../utils/crm-validacoes')

test('normaliza os dados obrigatórios de um contato do CRM', () => {
    const resultado = montarDadosLead({
        nome: '  Cliente Exemplo  ',
        telefone: '(47) 99909-4047',
        email: 'CLIENTE@EXAMPLE.COM',
        etapa: 'novo',
        origem: 'whatsapp'
    }, { exigirObrigatorios: true })

    assert.deepEqual(resultado, {
        dados: {
            nome: 'Cliente Exemplo',
            telefone: '47999094047',
            email: 'cliente@example.com',
            etapa: 'NOVO',
            origem: 'WHATSAPP'
        }
    })
})

test('exige nome e telefone ao cadastrar um contato', () => {
    assert.equal(
        montarDadosLead({ nome: 'Cliente' }, { exigirObrigatorios: true }).erro,
        'Nome e telefone são obrigatórios.'
    )
})

test('rejeita telefone, etapa e origem inválidos', () => {
    assert.equal(Boolean(montarDadosLead({ telefone: '123' }).erro), true)
    assert.equal(Boolean(montarDadosLead({ etapa: 'SEM_RESPOSTA' }).erro), true)
    assert.equal(Boolean(montarDadosLead({ origem: 'DESCONHECIDA' }).erro), true)
})

test('aceita campos opcionais vazios como nulos', () => {
    const resultado = montarDadosLead({
        email: '',
        imovel_id: '',
        proximo_contato: '',
        observacoes: ''
    })

    assert.deepEqual(resultado.dados, {
        email: null,
        imovel_id: null,
        proximo_contato: null,
        observacoes: null
    })
})

test('valida datas reais no formato ISO', () => {
    assert.equal(dataIsoValida('2027-02-28'), true)
    assert.equal(dataIsoValida('2027-02-29'), false)
    assert.equal(dataIsoValida('28/02/2027'), false)
})

test('rejeita imóvel inexistente em formato e observação acima do limite', () => {
    assert.equal(Boolean(montarDadosLead({ imovel_id: '-1' }).erro), true)
    assert.equal(Boolean(montarDadosLead({ observacoes: 'a'.repeat(3001) }).erro), true)
})
