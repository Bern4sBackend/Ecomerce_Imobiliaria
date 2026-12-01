const jwt = require('jsonwebtoken')
const Usuario = require('../models/Usuario')

async function authMiddleware(req, res, next) {
    const authorization = req.headers.authorization

    if (!authorization) {
        return res.status(401).json({ message: 'Token não informado!' })
    }

    const partes = authorization.split(' ')

    if (partes.length !== 2 || partes[0] !== 'Bearer' || !partes[1]) {
        return res.status(401).json({ message: 'Token inválido ou expirado!' })
    }

    const token = partes[1]

    let dadosToken

    try {
        dadosToken = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return res.status(401).json({ message: 'Token inválido ou expirado!' })
    }

    let usuario

    try {
        usuario = await Usuario.findByPk(dadosToken.id, {
            attributes: ['id', 'tipo']
        })
    } catch (err) {
        console.error('Erro ao validar usuário autenticado!', err)
        return res.status(500).json({ message: 'Erro ao validar a sessão!' })
    }

    if (!usuario || usuario.tipo !== dadosToken.tipo) {
        return res.status(401).json({
            message: 'Sua sessão precisa ser renovada. Faça login novamente!'
        })
    }

    req.usuario = { id: usuario.id, tipo: usuario.tipo }
    return next()
}

module.exports = authMiddleware

