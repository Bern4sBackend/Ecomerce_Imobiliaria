protegerPagina(['ADMIN'])

const estadoAdmin = {
    categorias: [],
    usuarios: [],
    corretores: [],
    imoveis: []
}

let graficoCategorias
let graficoStatus

configurarLogout()

async function lerResposta(resposta, mensagemPadrao) {
    const dados = await resposta.json()
    if (!resposta.ok) throw new Error(dados.message || mensagemPadrao)
    return dados
}

function criarBotaoTabela(texto, classe, acao) {
    const botao = document.createElement('button')
    botao.type = 'button'
    botao.className = `botao-tabela ${classe}`
    botao.textContent = texto
    botao.addEventListener('click', acao)
    return botao
}

function celula(texto) {
    const td = document.createElement('td')
    td.textContent = texto ?? '—'
    return td
}

function adicionarLinhaVazia(tbody, colunas, mensagem) {
    const tr = document.createElement('tr')
    const td = document.createElement('td')
    td.colSpan = colunas
    td.className = 'tabela-vazia'
    td.textContent = mensagem
    tr.appendChild(td)
    tbody.appendChild(tr)
}

function preencherResumoDashboard(resumo) {
    document.getElementById('total-imoveis-dashboard').textContent = resumo.total_imoveis
    document.getElementById('disponiveis-dashboard').textContent = resumo.imoveis_disponiveis
    document.getElementById('reservados-dashboard').textContent = resumo.imoveis_reservados
    document.getElementById('vendidos-dashboard').textContent = resumo.imoveis_vendidos
    document.getElementById('total-corretores-dashboard').textContent = resumo.total_corretores
    document.getElementById('total-categorias-dashboard').textContent = resumo.total_categorias
}

function renderizarGraficos(relatorioCategorias, relatorioStatus) {
    if (typeof Chart === 'undefined') {
        throw new Error('Não foi possível carregar o Chart.js.')
    }

    if (graficoCategorias) graficoCategorias.destroy()
    if (graficoStatus) graficoStatus.destroy()

    graficoCategorias = new Chart(document.getElementById('grafico-categorias'), {
        type: 'bar',
        data: {
            labels: relatorioCategorias.map((item) => item.categoria),
            datasets: [
                {
                    label: 'Imóveis',
                    data: relatorioCategorias.map((item) => item.total),
                    backgroundColor: '#c5a15a',
                    borderColor: '#987432',
                    borderWidth: 1,
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: 'rgba(10, 34, 57, 0.08)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    })

    graficoStatus = new Chart(document.getElementById('grafico-status'), {
        type: 'doughnut',
        data: {
            labels: relatorioStatus.map((item) => formatarStatus(item.status)),
            datasets: [
                {
                    data: relatorioStatus.map((item) => item.total),
                    backgroundColor: ['#197249', '#c5a15a', '#68727d'],
                    borderColor: '#ffffff',
                    borderWidth: 3,
                    hoverOffset: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        padding: 18
                    }
                }
            }
        }
    })
}

async function carregarDashboard() {
    const mensagem = document.getElementById('mensagem-dashboard')
    mensagem.textContent = 'Carregando indicadores...'
    mensagem.className = 'mensagem-status'
    mensagem.hidden = false

    try {
        const respostas = await Promise.all([
            fetchAutenticado(`${API_URL}/relatorios/resumo`),
            fetchAutenticado(`${API_URL}/relatorios/imoveis-por-categoria`),
            fetchAutenticado(`${API_URL}/relatorios/imoveis-por-status`)
        ])

        const [resumo, categorias, status] = await Promise.all([
            lerResposta(respostas[0], 'Não foi possível carregar o resumo.'),
            lerResposta(respostas[1], 'Não foi possível carregar o relatório por categoria.'),
            lerResposta(respostas[2], 'Não foi possível carregar o relatório por status.')
        ])

        preencherResumoDashboard(resumo)
        renderizarGraficos(categorias, status)
        document.getElementById('cards-dashboard').hidden = false
        document.getElementById('graficos-dashboard').hidden = false
        mensagem.hidden = true
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

function resetarCategoria() {
    document.getElementById('form-categoria-admin').reset()
    document.getElementById('categoria-admin-id').value = ''
    document.getElementById('titulo-form-categoria').textContent = 'Nova categoria'
    document.getElementById('cancelar-categoria').hidden = true
}

function editarCategoria(categoria) {
    document.getElementById('categoria-admin-id').value = categoria.id
    document.getElementById('categoria-admin-nome').value = categoria.nome
    document.getElementById('titulo-form-categoria').textContent = 'Editar categoria'
    document.getElementById('cancelar-categoria').hidden = false
    document.getElementById('categorias-admin').scrollIntoView({ behavior: 'smooth' })
}

function renderizarCategorias() {
    const tbody = document.getElementById('lista-categorias-admin')
    tbody.innerHTML = ''

    if (estadoAdmin.categorias.length === 0) {
        adicionarLinhaVazia(tbody, 3, 'Nenhuma categoria cadastrada.')
    }

    estadoAdmin.categorias.forEach((categoria) => {
        const tr = document.createElement('tr')
        const acoes = document.createElement('td')
        acoes.className = 'acoes-tabela'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarCategoria(categoria)),
            criarBotaoTabela('Excluir', 'excluir', () => excluirCategoria(categoria.id))
        )
        tr.append(celula(categoria.id), celula(categoria.nome), acoes)
        tbody.appendChild(tr)
    })

    preencherSelectCategorias()
}

async function carregarCategoriasAdmin() {
    const resposta = await fetch(`${API_URL}/categorias`)
    estadoAdmin.categorias = await lerResposta(resposta, 'Não foi possível carregar as categorias.')
    renderizarCategorias()
}

document.getElementById('form-categoria-admin').addEventListener('submit', async (event) => {
    event.preventDefault()
    const id = document.getElementById('categoria-admin-id').value
    const mensagem = document.getElementById('mensagem-categorias-admin')

    try {
        const resposta = await fetchAutenticado(
            id ? `${API_URL}/categorias/${id}` : `${API_URL}/categorias`,
            {
                method: id ? 'PATCH' : 'POST',
                body: JSON.stringify({ nome: document.getElementById('categoria-admin-nome').value.trim() })
            }
        )
        const dados = await lerResposta(resposta, 'Não foi possível salvar a categoria.')
        mostrarMensagem(mensagem, dados.message)
        resetarCategoria()
        await carregarCategoriasAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
})

document.getElementById('cancelar-categoria').addEventListener('click', resetarCategoria)

async function excluirCategoria(id) {
    if (!window.confirm('Deseja excluir esta categoria?')) return
    const mensagem = document.getElementById('mensagem-categorias-admin')

    try {
        const resposta = await fetchAutenticado(`${API_URL}/categorias/${id}`, { method: 'DELETE' })
        const dados = await lerResposta(resposta, 'Não foi possível excluir a categoria.')
        mostrarMensagem(mensagem, dados.message)
        await carregarCategoriasAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

function resetarCorretor() {
    document.getElementById('form-corretor-admin').reset()
    document.getElementById('corretor-admin-id').value = ''
    document.getElementById('titulo-form-corretor').textContent = 'Novo corretor'
    document.getElementById('cancelar-corretor').hidden = true
}

function preencherSelectUsuarios() {
    const select = document.getElementById('corretor-usuario-id')
    const valorAtual = select.value
    select.innerHTML = '<option value="">Selecione</option>'

    estadoAdmin.usuarios.forEach((usuario) => {
        const option = document.createElement('option')
        option.value = usuario.id
        option.textContent = `${usuario.nome} — ${usuario.email} (${usuario.tipo})`
        select.appendChild(option)
    })

    select.value = valorAtual
}

async function carregarUsuariosAdmin() {
    const resposta = await fetchAutenticado(`${API_URL}/usuarios/admin-opcoes`)
    estadoAdmin.usuarios = await lerResposta(resposta, 'Não foi possível carregar os usuários.')
    preencherSelectUsuarios()
}

function editarCorretor(corretor) {
    document.getElementById('corretor-admin-id').value = corretor.id
    document.getElementById('corretor-usuario-id').value = corretor.usuario_id
    document.getElementById('corretor-creci').value = corretor.creci
    document.getElementById('corretor-whatsapp').value = corretor.whatsapp
    document.getElementById('titulo-form-corretor').textContent = 'Editar corretor'
    document.getElementById('cancelar-corretor').hidden = false
    document.getElementById('corretores-admin').scrollIntoView({ behavior: 'smooth' })
}

function renderizarCorretores() {
    const tbody = document.getElementById('lista-corretores-admin')
    tbody.innerHTML = ''

    if (estadoAdmin.corretores.length === 0) {
        adicionarLinhaVazia(tbody, 5, 'Nenhum corretor cadastrado.')
    }

    estadoAdmin.corretores.forEach((corretor) => {
        const tr = document.createElement('tr')
        const acoes = document.createElement('td')
        acoes.className = 'acoes-tabela'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarCorretor(corretor)),
            criarBotaoTabela('Excluir', 'excluir', () => excluirCorretor(corretor.id))
        )
        const usuario = corretor.usuarioCorretor
        tr.append(
            celula(corretor.id),
            celula(usuario ? `${usuario.nome} (${usuario.email})` : `ID ${corretor.usuario_id}`),
            celula(corretor.creci),
            celula(corretor.whatsapp),
            acoes
        )
        tbody.appendChild(tr)
    })

    preencherSelectCorretores()
}

async function carregarCorretoresAdmin() {
    const resposta = await fetchAutenticado(`${API_URL}/corretores`)
    estadoAdmin.corretores = await lerResposta(resposta, 'Não foi possível carregar os corretores.')
    renderizarCorretores()
}

document.getElementById('form-corretor-admin').addEventListener('submit', async (event) => {
    event.preventDefault()
    const id = document.getElementById('corretor-admin-id').value
    const mensagem = document.getElementById('mensagem-corretores-admin')
    const dadosCorretor = {
        usuario_id: Number(document.getElementById('corretor-usuario-id').value),
        creci: document.getElementById('corretor-creci').value.trim(),
        whatsapp: document.getElementById('corretor-whatsapp').value.trim()
    }

    try {
        const resposta = await fetchAutenticado(
            id ? `${API_URL}/corretores/${id}` : `${API_URL}/corretores`,
            { method: id ? 'PUT' : 'POST', body: JSON.stringify(dadosCorretor) }
        )
        const dados = await lerResposta(resposta, 'Não foi possível salvar o corretor.')
        mostrarMensagem(mensagem, dados.message)
        resetarCorretor()
        await carregarCorretoresAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
})

document.getElementById('cancelar-corretor').addEventListener('click', resetarCorretor)

async function excluirCorretor(id) {
    if (!window.confirm('Deseja excluir este corretor?')) return
    const mensagem = document.getElementById('mensagem-corretores-admin')

    try {
        const resposta = await fetchAutenticado(`${API_URL}/corretores/${id}`, { method: 'DELETE' })
        const dados = await lerResposta(resposta, 'Não foi possível excluir o corretor.')
        mostrarMensagem(mensagem, dados.message)
        await carregarCorretoresAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

function preencherSelectCategorias() {
    const select = document.getElementById('imovel-categoria')
    const valorAtual = select.value
    select.innerHTML = '<option value="">Selecione</option>'
    estadoAdmin.categorias.forEach((categoria) => {
        const option = document.createElement('option')
        option.value = categoria.id
        option.textContent = categoria.nome
        select.appendChild(option)
    })
    select.value = valorAtual
}

function preencherSelectCorretores() {
    const select = document.getElementById('imovel-corretor')
    const valorAtual = select.value
    select.innerHTML = '<option value="">Selecione</option>'
    estadoAdmin.corretores.forEach((corretor) => {
        const option = document.createElement('option')
        option.value = corretor.id
        option.textContent = `${corretor.creci} — ID ${corretor.id}`
        select.appendChild(option)
    })
    select.value = valorAtual
}

function resetarImovel() {
    document.getElementById('form-imovel-admin').reset()
    document.getElementById('imovel-admin-id').value = ''
    document.getElementById('titulo-form-imovel').textContent = 'Novo imóvel'
    document.getElementById('cancelar-imovel').hidden = true
}

function editarImovel(imovel) {
    document.getElementById('imovel-admin-id').value = imovel.id
    document.getElementById('imovel-titulo').value = imovel.titulo
    document.getElementById('imovel-descricao').value = imovel.descricao
    document.getElementById('imovel-valor').value = imovel.valor
    document.getElementById('imovel-area').value = imovel.area_m2
    document.getElementById('imovel-quartos').value = imovel.quartos
    document.getElementById('imovel-banheiros').value = imovel.banheiros
    document.getElementById('imovel-cep').value = imovel.cep
    document.getElementById('imovel-rua').value = imovel.rua
    document.getElementById('imovel-bairro').value = imovel.bairro
    document.getElementById('imovel-cidade').value = imovel.cidade
    document.getElementById('imovel-status').value = imovel.status
    document.getElementById('imovel-categoria').value = imovel.categoria_id
    document.getElementById('imovel-corretor').value = imovel.corretor_id
    document.getElementById('imovel-imagem').value = imovel.imagem_url || ''
    document.getElementById('imovel-destaque').checked = Boolean(imovel.destaque)
    document.getElementById('titulo-form-imovel').textContent = 'Editar imóvel'
    document.getElementById('cancelar-imovel').hidden = false
    document.getElementById('imoveis-admin').scrollIntoView({ behavior: 'smooth' })
}

function obterDadosFormularioImovel() {
    return {
        titulo: document.getElementById('imovel-titulo').value.trim(),
        descricao: document.getElementById('imovel-descricao').value.trim(),
        valor: Number(document.getElementById('imovel-valor').value),
        quartos: Number(document.getElementById('imovel-quartos').value),
        banheiros: Number(document.getElementById('imovel-banheiros').value),
        area_m2: Number(document.getElementById('imovel-area').value),
        cep: document.getElementById('imovel-cep').value,
        rua: document.getElementById('imovel-rua').value.trim(),
        bairro: document.getElementById('imovel-bairro').value.trim(),
        cidade: document.getElementById('imovel-cidade').value.trim(),
        status: document.getElementById('imovel-status').value,
        categoria_id: Number(document.getElementById('imovel-categoria').value),
        corretor_id: Number(document.getElementById('imovel-corretor').value),
        imagem_url: document.getElementById('imovel-imagem').value.trim() || null,
        destaque: document.getElementById('imovel-destaque').checked
    }
}

function renderizarImoveisAdmin() {
    const tbody = document.getElementById('lista-imoveis-admin')
    tbody.innerHTML = ''

    if (estadoAdmin.imoveis.length === 0) {
        adicionarLinhaVazia(tbody, 7, 'Nenhum imóvel cadastrado.')
    }

    estadoAdmin.imoveis.forEach((imovel) => {
        const tr = document.createElement('tr')
        const statusTd = document.createElement('td')
        const statusSelect = document.createElement('select')
        statusSelect.className = 'select-tabela'
        ;['DISPONIVEL', 'RESERVADO', 'VENDIDO'].forEach((status) => {
            const option = document.createElement('option')
            option.value = status
            option.textContent = formatarStatus(status)
            statusSelect.appendChild(option)
        })
        statusSelect.value = imovel.status
        statusSelect.addEventListener('change', () => atualizarImovelParcial(imovel.id, { status: statusSelect.value }))
        statusTd.appendChild(statusSelect)

        const acoes = document.createElement('td')
        acoes.className = 'acoes-tabela'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarImovel(imovel)),
            criarBotaoTabela(imovel.destaque ? 'Remover destaque' : 'Destacar', 'destaque', () => atualizarImovelParcial(imovel.id, { destaque: !imovel.destaque })),
            criarBotaoTabela('Excluir', 'excluir', () => excluirImovel(imovel.id))
        )

        tr.append(
            celula(imovel.id),
            celula(imovel.titulo),
            celula(imovel.categoriaImovel ? imovel.categoriaImovel.nome : imovel.categoria_id),
            celula(formatarValor(imovel.valor)),
            statusTd,
            celula(imovel.destaque ? 'Sim' : 'Não'),
            acoes
        )
        tbody.appendChild(tr)
    })
}

async function carregarImoveisAdmin() {
    const resposta = await fetch(`${API_URL}/imoveis`)
    estadoAdmin.imoveis = await lerResposta(resposta, 'Não foi possível carregar os imóveis.')
    renderizarImoveisAdmin()
}

document.getElementById('form-imovel-admin').addEventListener('submit', async (event) => {
    event.preventDefault()
    const id = document.getElementById('imovel-admin-id').value
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    try {
        const resposta = await fetchAutenticado(
            id ? `${API_URL}/imoveis/${id}` : `${API_URL}/imoveis`,
            { method: id ? 'PUT' : 'POST', body: JSON.stringify(obterDadosFormularioImovel()) }
        )
        const dados = await lerResposta(resposta, 'Não foi possível salvar o imóvel.')
        mostrarMensagem(mensagem, dados.message)
        resetarImovel()
        await carregarImoveisAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
})

document.getElementById('cancelar-imovel').addEventListener('click', resetarImovel)

async function atualizarImovelParcial(id, valores) {
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    try {
        const resposta = await fetchAutenticado(`${API_URL}/imoveis/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(valores)
        })
        const dados = await lerResposta(resposta, 'Não foi possível atualizar o imóvel.')
        mostrarMensagem(mensagem, dados.message)
        await carregarImoveisAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
        await carregarImoveisAdmin()
    }
}

async function excluirImovel(id) {
    if (!window.confirm('Deseja excluir este imóvel?')) return
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    try {
        const resposta = await fetchAutenticado(`${API_URL}/imoveis/${id}`, { method: 'DELETE' })
        const dados = await lerResposta(resposta, 'Não foi possível excluir o imóvel.')
        mostrarMensagem(mensagem, dados.message)
        await carregarImoveisAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

async function iniciarAdmin() {
    const mensagem = document.getElementById('mensagem-imoveis-admin')
    try {
        await Promise.all([carregarCategoriasAdmin(), carregarUsuariosAdmin()])
        await carregarCorretoresAdmin()
        await carregarImoveisAdmin()
        await carregarDashboard()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

iniciarAdmin()
