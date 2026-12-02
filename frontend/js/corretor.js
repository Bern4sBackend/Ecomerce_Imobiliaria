protegerPaginaCorretor()

const formFiltrosCorretor = document.getElementById('form-filtros-corretor')
const listaImoveisCorretor = document.getElementById('lista-imoveis-corretor')
const statusImoveisCorretor = document.getElementById('status-imoveis-corretor')
const mensagemCorretor = document.getElementById('mensagem-corretor')
const idsSelecionados = new Set()
let imoveisExibidos = []

configurarLogout()

function atualizarQuantidadeSelecionados() {
    const quantidade = idsSelecionados.size
    document.getElementById('quantidade-selecionados').textContent = quantidade === 1
        ? '1 imóvel selecionado'
        : `${quantidade} imóveis selecionados`
}

function renderizarImoveis(imoveis) {
    imoveisExibidos = imoveis
    listaImoveisCorretor.innerHTML = ''
    document.getElementById('quantidade-resultados-corretor').textContent = imoveis.length === 1
        ? '1 imóvel'
        : `${imoveis.length} imóveis`

    if (imoveis.length === 0) {
        statusImoveisCorretor.textContent = 'Nenhum imóvel foi encontrado com esses filtros.'
        statusImoveisCorretor.className = 'mensagem-status mensagem-vazia'
        statusImoveisCorretor.hidden = false
        return
    }

    imoveis.forEach((imovel) => {
        const card = criarCardImovel(imovel, {
            selecionavel: true,
            selecionado: idsSelecionados.has(Number(imovel.id)),
            aoSelecionar(item, selecionado) {
                const id = Number(item.id)
                if (selecionado) idsSelecionados.add(id)
                else idsSelecionados.delete(id)
                atualizarQuantidadeSelecionados()
            }
        })
        listaImoveisCorretor.appendChild(card)
    })

    statusImoveisCorretor.hidden = true
}

async function buscarImoveisCorretor(url) {
    statusImoveisCorretor.textContent = 'Carregando imóveis...'
    statusImoveisCorretor.className = 'mensagem-status'
    statusImoveisCorretor.hidden = false

    try {
        const resposta = await fetch(url)
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.message || 'Não foi possível carregar os imóveis.')
        renderizarImoveis(dados)
    } catch (err) {
        mostrarMensagem(statusImoveisCorretor, err.message, 'erro')
    }
}

async function carregarCategoriasCorretor() {
    try {
        const resposta = await fetch(`${API_URL}/categorias`)
        const categorias = await resposta.json()
        if (!resposta.ok) return

        categorias.forEach((categoria) => {
            const option = document.createElement('option')
            option.value = categoria.nome
            option.textContent = categoria.nome
            document.getElementById('filtro-categoria').appendChild(option)
        })
    } catch (err) {
        console.error('Erro ao carregar categorias:', err)
    }
}

formFiltrosCorretor.addEventListener('submit', (event) => {
    event.preventDefault()
    const parametros = new URLSearchParams()

    for (const [nome, valor] of new FormData(formFiltrosCorretor).entries()) {
        if (String(valor).trim()) parametros.append(nome, String(valor).trim())
    }

    const query = parametros.toString()
    buscarImoveisCorretor(query ? `${API_URL}/imoveis/buscar?${query}` : `${API_URL}/imoveis`)
})

document.getElementById('btn-limpar-filtros-corretor').addEventListener('click', () => {
    formFiltrosCorretor.reset()
    buscarImoveisCorretor(`${API_URL}/imoveis`)
})

document.getElementById('btn-limpar-selecao').addEventListener('click', () => {
    idsSelecionados.clear()
    atualizarQuantidadeSelecionados()
    renderizarImoveis(imoveisExibidos)
})

document.getElementById('btn-gerar-selecao').addEventListener('click', async () => {
    if (idsSelecionados.size === 0) {
        mostrarMensagem(mensagemCorretor, 'Selecione pelo menos um imóvel.', 'erro')
        return
    }

    const botao = document.getElementById('btn-gerar-selecao')
    botao.disabled = true
    botao.textContent = 'Gerando...'

    try {
        const resposta = await fetchAutenticado(`${API_URL}/selecoes`, {
            method: 'POST',
            body: JSON.stringify({ imoveis: [...idsSelecionados] })
        })
        const resultado = await resposta.json()
        if (!resposta.ok) throw new Error(resultado.message || 'Não foi possível gerar a seleção.')

        const link = new URL(`./selecao.html?codigo=${resultado.dados.codigo}`, window.location.href).href
        document.getElementById('campo-link-gerado').value = link
        document.getElementById('link-gerado').hidden = false
        mostrarMensagem(mensagemCorretor, 'Seleção criada com sucesso! Copie o link para o cliente.')
        idsSelecionados.clear()
        atualizarQuantidadeSelecionados()
        renderizarImoveis(imoveisExibidos)
        carregarMinhasSelecoes()
    } catch (err) {
        mostrarMensagem(mensagemCorretor, err.message, 'erro')
    } finally {
        botao.disabled = false
        botao.textContent = 'Gerar seleção'
    }
})

async function copiarLink(link) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(link)
        return
    }

    const campo = document.createElement('textarea')
    campo.value = link
    campo.style.position = 'fixed'
    campo.style.opacity = '0'
    document.body.appendChild(campo)
    campo.select()
    document.execCommand('copy')
    campo.remove()
}

document.getElementById('btn-copiar-link').addEventListener('click', async () => {
    const link = document.getElementById('campo-link-gerado').value

    try {
        await copiarLink(link)
        mostrarMensagem(mensagemCorretor, 'Link copiado!')
    } catch (err) {
        mostrarMensagem(mensagemCorretor, 'Não foi possível copiar automaticamente. Selecione o link e copie manualmente.', 'erro')
    }
})

function criarItemSelecao(selecao) {
    const item = document.createElement('article')
    item.className = 'item-selecao'

    const quantidade = Array.isArray(selecao.imoveisSelecao) ? selecao.imoveisSelecao.length : 0
    const link = new URL(`./selecao.html?codigo=${selecao.codigo}`, window.location.href).href

    const conteudo = document.createElement('div')
    const codigo = document.createElement('strong')
    codigo.textContent = selecao.codigo
    const resumo = document.createElement('span')
    resumo.textContent = `${quantidade} imóvel(is) • ${new Date(selecao.criado_em).toLocaleDateString('pt-BR')}`
    conteudo.append(codigo, resumo)

    const acoes = document.createElement('div')
    acoes.className = 'item-selecao-acoes'
    const abrir = document.createElement('a')
    abrir.className = 'botao botao-neutro'
    abrir.href = link
    abrir.target = '_blank'
    abrir.rel = 'noopener noreferrer'
    abrir.textContent = 'Abrir'

    const copiar = document.createElement('button')
    copiar.className = 'botao botao-azul'
    copiar.type = 'button'
    copiar.textContent = 'Copiar link'
    copiar.addEventListener('click', async () => {
        try {
            await copiarLink(link)
            mostrarMensagem(document.getElementById('status-minhas-selecoes'), 'Link copiado!')
        } catch (err) {
            mostrarMensagem(document.getElementById('status-minhas-selecoes'), 'Não foi possível copiar o link.', 'erro')
        }
    })

    const excluir = document.createElement('button')
    excluir.className = 'botao botao-perigo'
    excluir.type = 'button'
    excluir.textContent = 'Excluir'
    excluir.addEventListener('click', () => excluirSelecao(selecao.id))

    acoes.append(abrir, copiar, excluir)
    item.append(conteudo, acoes)
    return item
}

async function carregarMinhasSelecoes() {
    const status = document.getElementById('status-minhas-selecoes')
    const lista = document.getElementById('lista-minhas-selecoes')

    try {
        const resposta = await fetchAutenticado(`${API_URL}/selecoes/minhas`)
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.message || 'Não foi possível carregar suas seleções.')

        lista.innerHTML = ''
        if (dados.length === 0) {
            status.textContent = 'Você ainda não criou nenhuma seleção.'
            status.className = 'mensagem-status mensagem-vazia'
            status.hidden = false
            return
        }

        dados.forEach((selecao) => lista.appendChild(criarItemSelecao(selecao)))
        status.hidden = true
    } catch (err) {
        mostrarMensagem(status, err.message, 'erro')
    }
}

async function excluirSelecao(id) {
    if (!window.confirm('Deseja realmente excluir esta seleção?')) return

    const status = document.getElementById('status-minhas-selecoes')
    try {
        const resposta = await fetchAutenticado(`${API_URL}/selecoes/${id}`, { method: 'DELETE' })
        const resultado = await resposta.json()
        if (!resposta.ok) throw new Error(resultado.message || 'Não foi possível excluir a seleção.')
        mostrarMensagem(status, resultado.message)
        carregarMinhasSelecoes()
    } catch (err) {
        mostrarMensagem(status, err.message, 'erro')
    }
}

carregarCategoriasCorretor()
buscarImoveisCorretor(`${API_URL}/imoveis`)
carregarMinhasSelecoes()
