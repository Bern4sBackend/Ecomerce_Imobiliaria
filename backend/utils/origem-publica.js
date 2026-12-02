function obterOrigemPublica(req) {
    const candidatos = [
        process.env.PUBLIC_API_URL,
        process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null,
        `${req.protocol}://${req.get('host')}`
    ]

    for (const candidato of candidatos) {
        if (!candidato) continue

        try {
            const valor = /^https?:\/\//i.test(candidato) ? candidato : `https://${candidato}`
            const url = new URL(valor)

            if (['http:', 'https:'].includes(url.protocol)) return url.origin
        } catch (err) {
            // Tenta a proxima origem disponivel.
        }
    }

    throw new Error('Nao foi possivel determinar a URL publica da API.')
}

module.exports = obterOrigemPublica
