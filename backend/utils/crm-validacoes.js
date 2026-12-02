const { validarEmail, normalizarTelefoneBrasil } = require('./validacoes')

const ETAPAS_CRM = ['NOVO', 'CONTATO', 'VISITA', 'NEGOCIACAO', 'CONCLUIDO', 'PERDIDO']
const ORIGENS_CRM = ['WHATSAPP', 'SITE', 'INDICACAO', 'REDES_SOCIAIS', 'OUTRO']
const CAMPOS_CRM = [
    'nome',
    'telefone',
    'email',
    'etapa',
    'origem',
    'imovel_id',
    'proximo_contato',
    'observacoes'
]

function dataIsoValida(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false

    const [ano, mes, dia] = valor.split('-').map(Number)
    const data = new Date(Date.UTC(ano, mes - 1, dia))

    return data.getUTCFullYear() === ano &&
        data.getUTCMonth() === mes - 1 &&
        data.getUTCDate() === dia
}

function montarDadosLead(valores = {}, opcoes = {}) {
    const exigirObrigatorios = Boolean(opcoes.exigirObrigatorios)
    const dados = {}

    if (exigirObrigatorios && (!valores.nome || !valores.telefone)) {
        return { erro: 'Nome e telefone são obrigatórios.' }
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'nome')) {
        const nome = String(valores.nome || '').trim()
        if (nome.length < 2 || nome.length > 150) {
            return { erro: 'Nome deve possuir entre 2 e 150 caracteres.' }
        }
        dados.nome = nome
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'telefone')) {
        const telefone = normalizarTelefoneBrasil(valores.telefone)
        if (!telefone) {
            return { erro: 'Informe um telefone brasileiro válido.' }
        }
        dados.telefone = telefone
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'email')) {
        const email = String(valores.email || '').trim().toLowerCase()
        if (email && !validarEmail(email)) {
            return { erro: 'Informe um e-mail válido.' }
        }
        dados.email = email || null
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'etapa')) {
        const etapa = String(valores.etapa || '').trim().toUpperCase()
        if (!ETAPAS_CRM.includes(etapa)) {
            return { erro: 'Etapa do atendimento inválida.' }
        }
        dados.etapa = etapa
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'origem')) {
        const origem = String(valores.origem || '').trim().toUpperCase()
        if (!ORIGENS_CRM.includes(origem)) {
            return { erro: 'Origem do contato inválida.' }
        }
        dados.origem = origem
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'imovel_id')) {
        if (valores.imovel_id === '' || valores.imovel_id === null) {
            dados.imovel_id = null
        } else {
            const imovelId = Number(valores.imovel_id)
            if (!Number.isInteger(imovelId) || imovelId <= 0) {
                return { erro: 'Imóvel de interesse inválido.' }
            }
            dados.imovel_id = imovelId
        }
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'proximo_contato')) {
        const proximoContato = String(valores.proximo_contato || '').trim()
        if (proximoContato && !dataIsoValida(proximoContato)) {
            return { erro: 'Data do próximo contato inválida.' }
        }
        dados.proximo_contato = proximoContato || null
    }

    if (Object.prototype.hasOwnProperty.call(valores, 'observacoes')) {
        const observacoes = String(valores.observacoes || '').trim()
        if (observacoes.length > 3000) {
            return { erro: 'Observações devem possuir no máximo 3000 caracteres.' }
        }
        dados.observacoes = observacoes || null
    }

    return { dados }
}

module.exports = {
    ETAPAS_CRM,
    ORIGENS_CRM,
    CAMPOS_CRM,
    dataIsoValida,
    montarDadosLead
}
