function adminMiddleware(req, res, next) {
    if (req.usuario.tipo !== 'ADMIN') {
        return res.status(403).json({ message: 'Acesso permitido somente para administradores!' })
    }

    next()
}

module.exports = adminMiddleware

