const bcrypt = require('bcrypt')
const { Op } = require('sequelize')
const conn = require('../db/conn')
const Usuario = require('../models/Usuario')
const Corretor = require('../models/Corretor')
const Imovel = require('../models/Imovel')
const Selecao = require('../models/Selecao')
const {
    validarEmail,
    validarCpf,
    normalizarTelefoneBrasil
} = require('../utils/validacoes')

async function consultarCep(cep) {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: AbortSignal.timeout(5000)
    })

    if (!resposta.ok) {
        return null
    }

    const endereco = await resposta.json()

    if (endereco.erro) {
        return null
    }

    return {
        rua: String(endereco.logradouro || '').trim() || 'Não informado',
        bairro: String(endereco.bairro || '').trim() || 'Não informado',
        cidade: String(endereco.localidade || '').trim()
    }
}

const cadastrar = async (req, res) => {
    const valores = req.body || {}
    const camposObrigatorios = ['nome', 'email', 'senha', 'cpf', 'telefone', 'cep']

    if (valores.aceite_privacidade !== true) {
        return res.status(400).json({
            message: 'Confirme que leu o Aviso de Privacidade e os Termos de Uso.'
        })
    }

    const possuiCampoVazio = camposObrigatorios.some((campo) => {
        return !valores[campo] || !String(valores[campo]).trim()
    })

    if (possuiCampoVazio) {
        return res.status(400).json({ message: 'Campos obrigatórios!' })
    }

    const email = String(valores.email).trim().toLowerCase()
    const nome = String(valores.nome).trim()
    const cpf = String(valores.cpf).replace(/\D/g, '')
    const cep = String(valores.cep).replace(/\D/g, '')
    const telefone = normalizarTelefoneBrasil(valores.telefone)

    try {
        if (nome.length > 100) {
            return res.status(400).json({ message: 'Nome deve possuir no maximo 100 caracteres!' })
        }

        if (!validarCpf(cpf)) {
            return res.status(400).json({ message: 'CPF inválido!' })
        }

        if (!validarEmail(email)) {
            return res.status(400).json({ message: 'E-mail inválido!' })
        }

        if (String(valores.senha).length < 8 || String(valores.senha).length > 72) {
            return res.status(400).json({ message: 'A senha deve ter entre 8 e 72 caracteres!' })
        }

        if (!telefone) {
            return res.status(400).json({ message: 'Telefone inválido!' })
        }

        const emailCadastrado = await Usuario.findOne({ where: { email: email } })

        if (emailCadastrado) {
            return res.status(409).json({ message: 'E-mail já cadastrado!' })
        }

        const cpfCadastrado = await Usuario.findOne({ where: { cpf: cpf } })

        if (cpfCadastrado) {
            return res.status(409).json({ message: 'CPF já cadastrado!' })
        }

        if (cep.length !== 8) {
            return res.status(400).json({ message: 'CEP inválido!' })
        }

        let endereco

        try {
            endereco = await consultarCep(cep)
        } catch (err) {
            console.error('Erro ao consultar o ViaCEP!', err)
            return res.status(502).json({ message: 'Não foi possível consultar o CEP!' })
        }

        if (!endereco || !endereco.cidade) {
            return res.status(400).json({ message: 'CEP inválido!' })
        }

        const senhaCriptografada = await bcrypt.hash(String(valores.senha), 10)

        const dadosUsuario = {
            nome: nome,
            email: email,
            senha: senhaCriptografada,
            cpf: cpf,
            telefone: telefone,
            cep: cep,
            rua: endereco.rua,
            bairro: endereco.bairro,
            cidade: endereco.cidade,
            tipo: 'CLIENTE'
        }

        await Usuario.create(dadosUsuario)

        res.status(201).json({ message: 'Usuário cadastrado com sucesso!' })
    } catch (err) {
        console.error('Erro ao cadastrar usuário!', err)
        res.status(500).json({ message: 'Erro ao cadastrar usuário!' })
    }
}

const perfil = async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.usuario.id)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        res.status(200).json({
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            cpf: usuario.cpf,
            telefone: usuario.telefone,
            cep: usuario.cep,
            rua: usuario.rua,
            bairro: usuario.bairro,
            cidade: usuario.cidade,
            tipo: usuario.tipo
        })
    } catch (err) {
        console.error('Erro ao consultar perfil!', err)
        res.status(500).json({ message: 'Erro ao consultar perfil!' })
    }
}

const atualizarPerfil = async (req, res) => {
    const valores = req.body || {}
    const camposPermitidos = ['nome', 'email', 'cpf', 'telefone', 'cep']
    const camposInformados = camposPermitidos.filter((campo) => {
        return Object.prototype.hasOwnProperty.call(valores, campo)
    })

    if (camposInformados.length === 0) {
        return res.status(400).json({ message: 'Informe ao menos um dado para atualizar!' })
    }

    if (camposInformados.some((campo) => !valores[campo] || !String(valores[campo]).trim())) {
        return res.status(400).json({ message: 'Os dados informados não podem ficar vazios!' })
    }

    try {
        const usuario = await Usuario.findByPk(req.usuario.id)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const dados = {}

        if (camposInformados.includes('nome')) {
            const nome = String(valores.nome).trim()

            if (nome.length > 100) {
                return res.status(400).json({ message: 'Nome deve possuir no maximo 100 caracteres!' })
            }

            dados.nome = nome
        }

        if (camposInformados.includes('email')) {
            const email = String(valores.email).trim().toLowerCase()

            if (!validarEmail(email)) {
                return res.status(400).json({ message: 'E-mail inválido!' })
            }

            const emailCadastrado = await Usuario.findOne({
                where: { email: email, id: { [Op.ne]: usuario.id } }
            })

            if (emailCadastrado) {
                return res.status(409).json({ message: 'E-mail já cadastrado!' })
            }

            dados.email = email
        }

        if (camposInformados.includes('cpf')) {
            const cpf = String(valores.cpf).replace(/\D/g, '')

            if (!validarCpf(cpf)) {
                return res.status(400).json({ message: 'CPF inválido!' })
            }

            const cpfCadastrado = await Usuario.findOne({
                where: { cpf: cpf, id: { [Op.ne]: usuario.id } }
            })

            if (cpfCadastrado) {
                return res.status(409).json({ message: 'CPF já cadastrado!' })
            }

            dados.cpf = cpf
        }

        if (camposInformados.includes('telefone')) {
            const telefone = normalizarTelefoneBrasil(valores.telefone)

            if (!telefone) {
                return res.status(400).json({ message: 'Telefone inválido!' })
            }

            dados.telefone = telefone
        }

        if (camposInformados.includes('cep')) {
            const cep = String(valores.cep).replace(/\D/g, '')

            if (cep.length !== 8) {
                return res.status(400).json({ message: 'CEP inválido!' })
            }

            let endereco

            try {
                endereco = await consultarCep(cep)
            } catch (err) {
                console.error('Erro ao consultar o ViaCEP!', err)
                return res.status(502).json({ message: 'Não foi possível consultar o CEP!' })
            }

            if (!endereco || !endereco.cidade) {
                return res.status(400).json({ message: 'CEP inválido!' })
            }

            Object.assign(dados, { cep: cep, ...endereco })
        }

        await usuario.update(dados)

        res.status(200).json({
            message: 'Perfil atualizado com sucesso!',
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                cpf: usuario.cpf,
                telefone: usuario.telefone,
                cep: usuario.cep,
                rua: usuario.rua,
                bairro: usuario.bairro,
                cidade: usuario.cidade,
                tipo: usuario.tipo
            }
        })
    } catch (err) {
        console.error('Erro ao atualizar perfil!', err)
        res.status(500).json({ message: 'Erro ao atualizar perfil!' })
    }
}

const alterarSenha = async (req, res) => {
    const { senhaAtual, novaSenha, confirmacaoSenha } = req.body || {}

    if (!senhaAtual || !novaSenha || !confirmacaoSenha || !String(novaSenha).trim()) {
        return res.status(400).json({ message: 'Preencha todos os campos de senha!' })
    }

    if (String(novaSenha).length < 8 || String(novaSenha).length > 72) {
        return res.status(400).json({ message: 'A nova senha deve ter entre 8 e 72 caracteres!' })
    }

    if (novaSenha !== confirmacaoSenha) {
        return res.status(400).json({ message: 'A confirmação da nova senha não confere!' })
    }

    try {
        const usuario = await Usuario.findByPk(req.usuario.id)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const senhaCorreta = await bcrypt.compare(String(senhaAtual), usuario.senha)

        if (!senhaCorreta) {
            return res.status(403).json({ message: 'A senha atual está incorreta!' })
        }

        const mesmaSenha = await bcrypt.compare(String(novaSenha), usuario.senha)

        if (mesmaSenha) {
            return res.status(400).json({ message: 'A nova senha deve ser diferente da senha atual!' })
        }

        const senhaCriptografada = await bcrypt.hash(String(novaSenha), 10)
        await usuario.update({ senha: senhaCriptografada })

        res.status(200).json({ message: 'Senha alterada com sucesso!' })
    } catch (err) {
        console.error('Erro ao alterar senha!', err)
        res.status(500).json({ message: 'Erro ao alterar senha!' })
    }
}

const apagarConta = async (req, res) => {
    const { senhaAtual } = req.body || {}

    if (!senhaAtual) {
        return res.status(400).json({ message: 'Informe sua senha atual para excluir a conta!' })
    }

    try {
        const usuario = await Usuario.findByPk(req.usuario.id)

        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const senhaCorreta = await bcrypt.compare(String(senhaAtual), usuario.senha)

        if (!senhaCorreta) {
            return res.status(403).json({ message: 'Senha incorreta. A conta não foi excluída!' })
        }

        if (usuario.tipo === 'ADMIN') {
            const totalAdministradores = await Usuario.count({ where: { tipo: 'ADMIN' } })

            if (totalAdministradores <= 1) {
                return res.status(409).json({
                    message: 'O único administrador do sistema não pode excluir a própria conta.'
                })
            }
        }

        const corretor = await Corretor.findOne({ where: { usuario_id: usuario.id } })

        if (corretor) {
            const [imovel, selecao] = await Promise.all([
                Imovel.findOne({ where: { corretor_id: corretor.id }, attributes: ['id'] }),
                Selecao.findOne({ where: { corretor_id: corretor.id }, attributes: ['id'] })
            ])

            if (imovel || selecao) {
                return res.status(409).json({
                    message: 'A conta não pode ser excluída enquanto houver imóveis ou seleções vinculados ao perfil de corretor.'
                })
            }
        }

        await conn.transaction(async (transaction) => {
            if (corretor) {
                await corretor.destroy({ transaction: transaction })
            }

            await usuario.destroy({ transaction: transaction })
        })

        res.status(200).json({ message: 'Conta excluída com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir conta!', err)
        res.status(500).json({ message: 'Erro ao excluir conta!' })
    }
}

const listarOpcoesAdmin = async (req, res) => {
    try {
        const usuarios = await Usuario.findAll({
            attributes: ['id', 'nome', 'email', 'tipo'],
            order: [['nome', 'ASC']]
        })

        res.status(200).json(usuarios)
    } catch (err) {
        console.error('Erro ao listar opções de usuários!', err)
        res.status(500).json({ message: 'Erro ao listar usuários!' })
    }
}

module.exports = {
    cadastrar,
    perfil,
    atualizarPerfil,
    alterarSenha,
    apagarConta,
    listarOpcoesAdmin
}
