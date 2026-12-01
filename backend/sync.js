require('dotenv').config({ quiet: true })

const conn = require('./db/conn')
require('./models/rel')

async function dataBaseSync() {
    try {
        await conn.sync()
        console.log('Tabelas sincronizadas com sucesso!')
    } catch (err) {
        console.error('Erro de sincronizacao!', err.message || err)
        process.exitCode = 1
    } finally {
        await conn.close()
        console.log('Conexao com o banco de dados encerrada.')
    }
}

dataBaseSync()
