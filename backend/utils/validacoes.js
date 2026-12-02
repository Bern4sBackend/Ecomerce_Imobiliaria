function validarEmail(email) {
    const emailNormalizado = String(email).trim()
    return emailNormalizado.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)
}

function validarCpf(cpfInformado) {
    const cpf = String(cpfInformado || '').replace(/\D/g, '')

    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
        return false
    }

    function calcularDigito(tamanho) {
        let soma = 0

        for (let indice = 0; indice < tamanho; indice++) {
            soma += Number(cpf[indice]) * (tamanho + 1 - indice)
        }

        const resto = (soma * 10) % 11
        return resto === 10 ? 0 : resto
    }

    return calcularDigito(9) === Number(cpf[9]) &&
        calcularDigito(10) === Number(cpf[10])
}

function normalizarTelefoneBrasil(telefone) {
    const digitos = String(telefone || '').replace(/\D/g, '')
    const possuiCodigoPais = digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)
    const possuiFormatoLocal = digitos.length === 10 || digitos.length === 11

    return possuiCodigoPais || possuiFormatoLocal ? digitos : null
}

function validarUrlHttp(urlInformada, limite = 500) {
    const valor = String(urlInformada || '').trim()

    if (!valor || valor.length > limite) {
        return false
    }

    try {
        const url = new URL(valor)
        return url.protocol === 'http:' || url.protocol === 'https:'
    } catch (err) {
        return false
    }
}

module.exports = {
    validarEmail,
    validarCpf,
    normalizarTelefoneBrasil,
    validarUrlHttp
}
