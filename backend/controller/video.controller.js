const multer = require('multer')
const {
    salvarVideo,
    gerarUrlTemporariaVideo,
    removerVideo,
    validarChaveVideo
} = require('../services/imagem.service')
const obterOrigemPublica = require('../utils/origem-publica')

const receberArquivo = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, arquivo, callback) => {
        const pareceVideo = String(arquivo.mimetype || '').startsWith('video/')
        const extensaoConhecida = /\.(mp4|webm|mov|m4v)$/i.test(arquivo.originalname || '')

        if (!pareceVideo && !extensaoConhecida) {
            return callback(new Error('Envie um arquivo de video MP4, WebM ou MOV.'))
        }

        callback(null, true)
    }
}).single('video')

function processarUpload(req, res, next) {
    receberArquivo(req, res, (erro) => {
        if (!erro) return next()

        if (erro instanceof multer.MulterError && erro.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'O video deve possuir no maximo 50 MB.' })
        }

        return res.status(400).json({ message: erro.message || 'Nao foi possivel receber o video.' })
    })
}

const enviar = async (req, res) => {
    if (!req.file || !req.file.buffer) {
        return res.status(400).json({ message: 'Selecione um video para enviar.' })
    }

    try {
        const chave = await salvarVideo(req.file.buffer, {
            nomeOriginal: req.file.originalname,
            mimeType: req.file.mimetype
        })
        const origem = obterOrigemPublica(req)

        return res.status(201).json({
            message: 'Video enviado com sucesso!',
            chave,
            video_url: `${origem}/videos/${encodeURIComponent(chave)}`
        })
    } catch (erro) {
        console.error('Erro ao enviar video!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        if (erro.codigo === 'VIDEO_INVALIDO') {
            return res.status(400).json({ message: 'O arquivo nao e um video MP4, WebM ou MOV valido.' })
        }

        return res.status(502).json({ message: 'Nao foi possivel armazenar o video. Tente novamente.' })
    }
}

const servir = async (req, res) => {
    const chave = validarChaveVideo(req.params.chave)
    if (!chave) return res.status(404).json({ message: 'Video nao encontrado.' })

    try {
        const url = await gerarUrlTemporariaVideo(chave)
        res.set('Cache-Control', 'public, max-age=300')
        return res.redirect(302, url)
    } catch (erro) {
        console.error('Erro ao abrir video!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        return res.status(404).json({ message: 'Video nao encontrado.' })
    }
}

const apagar = async (req, res) => {
    const chave = validarChaveVideo(req.params.chave)
    if (!chave) return res.status(404).json({ message: 'Video nao encontrado.' })

    try {
        await removerVideo(chave)
        return res.status(200).json({ message: 'Video removido com sucesso!' })
    } catch (erro) {
        console.error('Erro ao remover video!', erro)

        if (erro.codigo === 'BUCKET_NAO_CONFIGURADO') {
            return res.status(503).json({ message: erro.message })
        }

        return res.status(500).json({ message: 'Nao foi possivel remover o video.' })
    }
}

module.exports = {
    processarUpload,
    enviar,
    servir,
    apagar
}
