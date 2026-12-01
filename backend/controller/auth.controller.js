const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Usuario = require('../models/Usuario')
const Corretor = require('../models/Corretor')

const login = async (req, res) => {
    const valores = req.body || {}

    if (!valores.email || !String(valores.email).trim() ||
        !valores.senha || !String(valores.senha).trim()) {
        return res.status(400).json({ message: 'E-mail e senha são obrigatórios!' })
    }

    const email = String(valores.email).trim().toLowerCase()

    try {
        const usuario = await Usuario.findOne({ where: { email: email } })

        if (!usuario) {
            return res.status(401).json({ message: 'E-mail ou senha inválidos.' })
        }

        const senhaCorreta = await bcrypt.compare(String(valores.senha), usuario.senha)

        if (!senhaCorreta) {
            return res.status(401).json({ message: 'E-mail ou senha inválidos.' })
        }

        const perfilCorretor = await Corretor.findOne({
            where: { usuario_id: usuario.id },
            attributes: ['id']
        })

        const token = jwt.sign(
            {
                id: usuario.id,
                tipo: usuario.tipo
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        )

        res.status(200).json({
            message: 'Login realizado com sucesso!',
            token: token,
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                tipo: usuario.tipo,
                possuiPerfilCorretor: Boolean(perfilCorretor)
            }
        })
    } catch (err) {
        console.error('Erro ao realizar login!', err)
        res.status(500).json({ message: 'Erro ao realizar login!' })
    }
}

module.exports = { login }

