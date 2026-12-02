const multer = require('multer')
const {
    salvarImagem,
    gerarUrlTemporaria,
    removerImagem,
    validarChave
} = require('../services/imagem.service')

const receberArquivo = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 12 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, arquivo, callback) => {
        const pareceImagem = String(arquivo.mimetype || '').startsWith('image/')
        const extensaoConhecida = /\.(jpe?g|png|webp|heic|heif|avif|tiff?)$/i.test(arquivo.originalname || '')

        if (!pareceImagem && !extensaoConhecida) {
            return callback(new Error('Envie um arquivo de imagem valido.'))
        }

        callback(null, true)
    }
}).single('imagem')

function processarUpload(req, res, next) {
    receberArquivo(req, res, (erro) => {
        if (!erro) return next()

        if (erro instanceof multer.MulterError && erro.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'A imagem deve possuir no maximo 12 MB.' })
        }

        return res.status(400).json({ message: erro.message || 'Nao foi possivel receber a imagem.' })
    })
}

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

            if (['http:', 'https:'].includes(url.protocol)) {
                return url.origin
            }
        } catch (err) {
            // Tenta a proxima origem disponivel.
        }
    }

    throw new Error('Nao foi possivel determinar a URL publica da API.')
}

const enviar = async (req, res) => {
    if (!req.file || !req.file.buffer) {
        return res.status(400).json({ message: 'Selecione uma imagem para enviar.' })
    }

    try {
        const chave = await salvarImagem(req.file.buffer, {
            nomeOriginal: req.file.originalname,
            mimeType: req.file.mimetype
        })
        const origem = obterOrigemPublica(req)

        res.status(201).json({
            message: 'Imagem enviada com sucesso!',
            chave: chave,
            imagem_url: `${origem}/imagens/${encodeURIComponent(chave)}`
        })
    } catch (erro) {
        console.error('Erro ao enviar imagem!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        if (erro.codigo === 'IMAGEM_INVALIDA') {
            return res.status(400).json({
                message: 'O arquivo nao pode ser processado como imagem. Tente JPG, PNG, WebP ou HEIC.'
            })
        }

        return res.status(502).json({ message: 'Nao foi possivel armazenar a imagem. Tente novamente.' })
    }
}

const servir = async (req, res) => {
    const chave = validarChave(req.params.chave)

    if (!chave) {
        return res.status(404).json({ message: 'Imagem nao encontrada.' })
    }

    try {
        const url = await gerarUrlTemporaria(chave)
        res.set('Cache-Control', 'public, max-age=300')
        return res.redirect(302, url)
    } catch (erro) {
        console.error('Erro ao abrir imagem!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        return res.status(404).json({ message: 'Imagem nao encontrada.' })
    }
}

const apagar = async (req, res) => {
    const chave = validarChave(req.params.chave)

    if (!chave) {
        return res.status(404).json({ message: 'Imagem nao encontrada.' })
    }

    try {
        await removerImagem(chave)
        return res.status(200).json({ message: 'Imagem removida com sucesso!' })
    } catch (erro) {
        console.error('Erro ao remover imagem!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        return res.status(500).json({ message: 'Nao foi possivel remover a imagem.' })
    }
}

module.exports = {
    processarUpload,
    enviar,
    servir,
    apagar
}
