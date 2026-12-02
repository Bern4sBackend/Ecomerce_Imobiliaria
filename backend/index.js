require('dotenv').config({ quiet: true })

const express = require('express')
const cors = require('cors')

const app = express()
const PORT = Number(process.env.PORT) || 3000
const hostname = process.env.HOST || '0.0.0.0'
const origensPermitidas = String(process.env.FRONTEND_URL || '')
    .split(',')
    .map((origem) => origem.trim().replace(/\/$/, ''))
    .filter(Boolean)

const conn = require('./db/conn')
require('./models/rel')

const authMiddleware = require('./middleware/auth.middleware')
const adminMiddleware = require('./middleware/admin.middleware')
const authController = require('./controller/auth.controller')
const usuarioController = require('./controller/usuario.controller')
const categoriaController = require('./controller/categoria.controller')
const corretorController = require('./controller/corretor.controller')
const imovelController = require('./controller/imovel.controller')
const selecaoController = require('./controller/selecao.controller')
const relatorioController = require('./controller/relatorio.controller')

// ---------- Middlewares ----------
app.use(cors(origensPermitidas.length > 0 ? {
    origin: (origem, callback) => {
        const origemNormalizada = String(origem || '').replace(/\/$/, '')
        const origemPermitida = !origem || origensPermitidas.includes(origemNormalizada)
        callback(null, origemPermitida)
    }
} : undefined))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && Object.prototype.hasOwnProperty.call(err, 'body')) {
        return res.status(400).json({ message: 'JSON inválido!' })
    }

    next(err)
})
// ---------------------------------

// ---------- Rota publica de teste ----------
app.post('/usuarios', usuarioController.cadastrar)
app.post('/login', authController.login)
app.get('/categorias', categoriaController.listar)
app.get('/categorias/:id', categoriaController.consultar)
app.get('/imoveis', imovelController.listar)
app.get('/imoveis/buscar', imovelController.buscar)
app.get('/imoveis/:id', imovelController.consultar)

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

app.post('/imoveis', imovelController.cadastrar)
app.put('/imoveis/:id', imovelController.atualizar)
app.patch('/imoveis/:id', imovelController.atualizarParcial)
app.delete('/imoveis/:id', imovelController.apagar)
// -------------------------------------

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
