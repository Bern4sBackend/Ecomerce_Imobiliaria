require('dotenv').config({ quiet: true })

const bcrypt = require('bcrypt')
const conn = require('../db/conn')
const Usuario = require('../models/Usuario')
require('../models/rel')

const {
    validarEmail,
    validarCpf,
    normalizarTelefoneBrasil
} = require('../utils/validacoes')

function lerVariavel(nome) {
    return String(process.env[nome] || '').trim()
}

async function criarAdministradorInicial() {
    await conn.sync()

    const administradorExistente = await Usuario.findOne({
        where: { tipo: 'ADMIN' },
        attributes: ['id', 'email']
    })

    if (administradorExistente) {
        console.log(`Administrador inicial já existe: ${administradorExistente.email}`)
        return
    }

    const nome = lerVariavel('ADMIN_NAME') || 'Administrador'
    const email = lerVariavel('ADMIN_EMAIL').toLowerCase()
    const senha = String(process.env.ADMIN_PASSWORD || '')
    const cpf = lerVariavel('ADMIN_CPF').replace(/\D/g, '')
    const telefone = normalizarTelefoneBrasil(lerVariavel('ADMIN_PHONE'))
    const cep = lerVariavel('ADMIN_CEP').replace(/\D/g, '')
    const rua = lerVariavel('ADMIN_STREET') || 'Não informado'
    const bairro = lerVariavel('ADMIN_NEIGHBORHOOD') || 'Não informado'
    const cidade = lerVariavel('ADMIN_CITY')

    if (!validarEmail(email)) {
        throw new Error('ADMIN_EMAIL não foi informado ou é inválido.')
    }

    if (senha.length < 12 || senha.length > 72) {
        throw new Error('ADMIN_PASSWORD deve possuir entre 12 e 72 caracteres.')
    }

    if (!validarCpf(cpf)) {
        throw new Error('ADMIN_CPF não foi informado ou é inválido.')
    }

    if (!telefone) {
        throw new Error('ADMIN_PHONE não foi informado ou é inválido.')
    }

    if (cep.length !== 8 || !cidade) {
        throw new Error('Informe ADMIN_CEP e ADMIN_CITY corretamente.')
    }

    const usuarioComMesmoEmail = await Usuario.findOne({ where: { email: email } })
    const usuarioComMesmoCpf = await Usuario.findOne({ where: { cpf: cpf } })

    if (usuarioComMesmoEmail || usuarioComMesmoCpf) {
        throw new Error('Já existe um usuário com o e-mail ou CPF configurado para o administrador.')
    }

    const senhaCriptografada = await bcrypt.hash(senha, 12)

    await Usuario.create({
        nome: nome,
        email: email,
        senha: senhaCriptografada,
        cpf: cpf,
        telefone: telefone,
        cep: cep,
        rua: rua,
        bairro: bairro,
        cidade: cidade,
        tipo: 'ADMIN'
    })

    console.log(`Administrador inicial criado com sucesso: ${email}`)
}

criarAdministradorInicial()
    .catch((erro) => {
        console.error('Não foi possível criar o administrador inicial:', erro.message || erro)
        process.exitCode = 1
    })
    .finally(async () => {
        await conn.close()
    })
