require('dotenv').config({ quiet: true })

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const { rateLimit } = require('express-rate-limit')

const app = express()
const PORT = Number(process.env.PORT) || 3000
const hostname = process.env.HOST || '0.0.0.0'
const jwtSecret = String(process.env.JWT_SECRET || '')
const origensPermitidas = String(process.env.FRONTEND_URL || '')
    .split(',')
    .map((origem) => origem.trim().replace(/\/$/, ''))
    .filter(Boolean)

if (process.env.NODE_ENV === 'production' && jwtSecret.length < 32) {
    throw new Error('JWT_SECRET deve possuir pelo menos 32 caracteres em producao.')
}

const conn = require('./db/conn')
require('./models/rel')

const authMiddleware = require('./middleware/auth.middleware')
const adminMiddleware = require('./middleware/admin.middleware')
const authController = require('./controller/auth.controller')
const usuarioController = require('./controller/usuario.controller')
const categoriaController = require('./controller/categoria.controller')
const corretorController = require('./controller/corretor.controller')
const imovelController = require('./controller/imovel.controller')
const imagemController = require('./controller/imagem.controller')
const videoController = require('./controller/video.controller')
const selecaoController = require('./controller/selecao.controller')
const relatorioController = require('./controller/relatorio.controller')
const crmController = require('./controller/crm.controller')

// ---------- Middlewares ----------
app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(cors(origensPermitidas.length > 0 ? {
    origin: (origem, callback) => {
        const origemNormalizada = String(origem || '').replace(/\/$/, '')
        const origemPermitida = !origem || origensPermitidas.includes(origemNormalizada)
        callback(null, origemPermitida)
    }
} : undefined))

const limitadorGeral = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Muitas requisicoes. Aguarde alguns minutos e tente novamente.' }
})

const limitadorAcesso = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { message: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }
})

app.use(limitadorGeral)
app.use(express.urlencoded({ extended: true, limit: '100kb' }))
app.use(express.json({ limit: '100kb' }))
// ---------------------------------

// ---------- Rota publica de teste ----------
app.post('/usuarios', limitadorAcesso, usuarioController.cadastrar)
app.post('/login', limitadorAcesso, authController.login)
app.get('/categorias', categoriaController.listar)
app.get('/categorias/:id', categoriaController.consultar)
app.get('/imoveis', imovelController.listar)
app.get('/imoveis/buscar', imovelController.buscar)
app.get('/imoveis/:id', imovelController.consultar)
app.get('/imagens/:chave', imagemController.servir)
app.get('/videos/:chave', videoController.servir)

// A rota exata precisa vir antes da rota pública com parâmetro.
app.get('/selecoes/minhas', authMiddleware, selecaoController.listarMinhas)
app.get('/selecoes/:codigo', selecaoController.consultarPorCodigo)

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Portal Imobiliario esta rodando!'
    })
})

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' })
})
// -------------------------------------------

// ---------- Rotas privadas ----------
app.use(authMiddleware)

app.get('/usuarios/perfil', usuarioController.perfil)
app.patch('/usuarios/perfil', usuarioController.atualizarPerfil)
app.patch('/usuarios/perfil/senha', usuarioController.alterarSenha)
app.delete('/usuarios/perfil', usuarioController.apagarConta)

app.post('/selecoes', selecaoController.criar)
app.delete('/selecoes/:id', selecaoController.apagar)

app.use(adminMiddleware)

app.get('/usuarios/admin-opcoes', usuarioController.listarOpcoesAdmin)

app.get('/relatorios/imoveis-por-categoria', relatorioController.imoveisPorCategoria)
app.get('/relatorios/imoveis-por-status', relatorioController.imoveisPorStatus)
app.get('/relatorios/resumo', relatorioController.resumo)

app.get('/crm/leads', crmController.listar)
app.post('/crm/leads', crmController.cadastrar)
app.patch('/crm/leads/:id', crmController.atualizar)
app.delete('/crm/leads/:id', crmController.apagar)

app.post('/categorias', categoriaController.cadastrar)
app.put('/categorias/:id', categoriaController.atualizar)
app.patch('/categorias/:id', categoriaController.atualizarParcial)
app.delete('/categorias/:id', categoriaController.apagar)

app.get('/corretores', corretorController.listar)
app.get('/corretores/:id', corretorController.consultar)
app.post('/corretores', corretorController.cadastrar)
app.put('/corretores/:id', corretorController.atualizar)
app.patch('/corretores/:id', corretorController.atualizarParcial)
app.delete('/corretores/:id', corretorController.apagar)

app.post('/imagens', imagemController.processarUpload, imagemController.enviar)
app.delete('/imagens/:chave', imagemController.apagar)
app.post('/videos', videoController.processarUpload, videoController.enviar)
app.delete('/videos/:chave', videoController.apagar)

app.post('/imoveis', imovelController.cadastrar)
app.put('/imoveis/:id', imovelController.atualizar)
app.patch('/imoveis/:id', imovelController.atualizarParcial)
app.delete('/imoveis/:id', imovelController.apagar)
// -------------------------------------

app.use((req, res) => {
    res.status(404).json({ message: 'Rota nao encontrada.' })
})

app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err)
    }

    if (err instanceof SyntaxError && err.status === 400 &&
        Object.prototype.hasOwnProperty.call(err, 'body')) {
        return res.status(400).json({ message: 'JSON invalido!' })
    }

    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Conteudo enviado excede o limite permitido.' })
    }

    console.error('Erro nao tratado na API!', err)
    return res.status(500).json({ message: 'Erro interno do servidor.' })
})

// ---------- Servidor ----------
conn.sync()
    .then(() => {
        app.listen(PORT, hostname, () => {
            console.log(`Servidor rodando em http://${hostname}:${PORT}`)
        })
    })
    .catch((err) => {
        console.error('Erro de conexao com o banco de dados!', err.message || err)
        process.exitCode = 1
    })
