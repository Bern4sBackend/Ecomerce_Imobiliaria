protegerPagina(['ADMIN'])

const estadoAdmin = {
    categorias: [],
    usuarios: [],
    corretores: [],
    imoveis: []
}

let graficoCategorias
let graficoStatus
let imagensFormulario = []
let proximoIdImagem = 1
let videoFormulario = null

const TAMANHO_MAXIMO_IMAGEM = 12 * 1024 * 1024
const MAXIMO_IMAGENS_IMOVEL = 12
const TAMANHO_MAXIMO_VIDEO = 50 * 1024 * 1024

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
    const formulario = document.getElementById('form-categoria-admin')
    formulario.reset()
    formulario.classList.remove('modo-edicao')
    document.getElementById('categoria-admin-id').value = ''
    document.getElementById('titulo-form-categoria').textContent = 'Nova categoria'
    document.getElementById('cancelar-categoria').hidden = true
    formulario.querySelector('button[type="submit"]').textContent = 'Salvar'
}

function editarCategoria(categoria) {
    const formulario = document.getElementById('form-categoria-admin')
    document.getElementById('categoria-admin-id').value = categoria.id
    document.getElementById('categoria-admin-nome').value = categoria.nome
    document.getElementById('titulo-form-categoria').textContent = 'Editar categoria'
    document.getElementById('cancelar-categoria').hidden = false
    formulario.classList.add('modo-edicao')
    formulario.querySelector('button[type="submit"]').textContent = 'Atualizar categoria'
    formulario.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function renderizarCategorias() {
    const tbody = document.getElementById('lista-categorias-admin')
    tbody.innerHTML = ''

    if (estadoAdmin.categorias.length === 0) {
        adicionarLinhaVazia(tbody, 3, 'Nenhuma categoria cadastrada.')
    }

    estadoAdmin.categorias.forEach((categoria) => {
        const tr = document.createElement('tr')
        tr.className = 'linha-card-mobile'
        const acoes = document.createElement('td')
        acoes.className = 'acoes-tabela'
        acoes.dataset.label = 'Ações'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarCategoria(categoria)),
            criarBotaoTabela('Excluir', 'excluir', () => excluirCategoria(categoria.id))
        )
        const idTd = celula(categoria.id)
        const nomeTd = celula(categoria.nome)
        idTd.dataset.label = 'ID'
        nomeTd.dataset.label = 'Nome'
        tr.append(idTd, nomeTd, acoes)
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
    const botao = event.currentTarget.querySelector('button[type="submit"]')
    botao.disabled = true
    botao.textContent = id ? 'Atualizando...' : 'Salvando...'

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
    } finally {
        botao.disabled = false
        botao.textContent = document.getElementById('categoria-admin-id').value
            ? 'Atualizar categoria'
            : 'Salvar'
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
    const formulario = document.getElementById('form-corretor-admin')
    formulario.reset()
    formulario.classList.remove('modo-edicao')
    document.getElementById('corretor-admin-id').value = ''
    document.getElementById('titulo-form-corretor').textContent = 'Novo corretor'
    document.getElementById('cancelar-corretor').hidden = true
    formulario.querySelector('button[type="submit"]').textContent = 'Salvar'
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
    const formulario = document.getElementById('form-corretor-admin')
    document.getElementById('corretor-admin-id').value = corretor.id
    document.getElementById('corretor-usuario-id').value = corretor.usuario_id
    document.getElementById('corretor-creci').value = corretor.creci
    document.getElementById('corretor-whatsapp').value = corretor.whatsapp
    document.getElementById('titulo-form-corretor').textContent = 'Editar corretor'
    document.getElementById('cancelar-corretor').hidden = false
    formulario.classList.add('modo-edicao')
    formulario.querySelector('button[type="submit"]').textContent = 'Atualizar corretor'
    formulario.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function renderizarCorretores() {
    const tbody = document.getElementById('lista-corretores-admin')
    tbody.innerHTML = ''

    if (estadoAdmin.corretores.length === 0) {
        adicionarLinhaVazia(tbody, 5, 'Nenhum corretor cadastrado.')
    }

    estadoAdmin.corretores.forEach((corretor) => {
        const tr = document.createElement('tr')
        tr.className = 'linha-card-mobile'
        const acoes = document.createElement('td')
        acoes.className = 'acoes-tabela'
        acoes.dataset.label = 'Ações'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarCorretor(corretor)),
            criarBotaoTabela('Excluir', 'excluir', () => excluirCorretor(corretor.id))
        )
        const usuario = corretor.usuarioCorretor
        const idTd = celula(corretor.id)
        const usuarioTd = celula(usuario ? `${usuario.nome} (${usuario.email})` : `ID ${corretor.usuario_id}`)
        const creciTd = celula(corretor.creci)
        const whatsappTd = celula(corretor.whatsapp)
        idTd.dataset.label = 'ID'
        usuarioTd.dataset.label = 'Usuário'
        creciTd.dataset.label = 'CRECI'
        whatsappTd.dataset.label = 'WhatsApp'
        tr.append(idTd, usuarioTd, creciTd, whatsappTd, acoes)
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
    const botao = event.currentTarget.querySelector('button[type="submit"]')
    const dadosCorretor = {
        usuario_id: Number(document.getElementById('corretor-usuario-id').value),
        creci: document.getElementById('corretor-creci').value.trim(),
        whatsapp: document.getElementById('corretor-whatsapp').value.trim()
    }
    botao.disabled = true
    botao.textContent = id ? 'Atualizando...' : 'Salvando...'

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
    } finally {
        botao.disabled = false
        botao.textContent = document.getElementById('corretor-admin-id').value
            ? 'Atualizar corretor'
            : 'Salvar'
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

function liberarPreviewsImagens() {
    imagensFormulario.forEach((imagem) => {
        if (imagem.previewUrl) URL.revokeObjectURL(imagem.previewUrl)
    })
}

function renderizarGaleriaFormulario() {
    const galeria = document.getElementById('galeria-imagens-admin')
    const limpar = document.getElementById('limpar-imagens')
    const ajuda = document.getElementById('ajuda-upload-imagem')
    galeria.innerHTML = ''

    imagensFormulario.forEach((imagem, indice) => {
        const item = document.createElement('article')
        item.className = 'imagem-admin-item'

        const preview = document.createElement('img')
        preview.alt = indice === 0 ? 'Prévia da foto de capa' : `Prévia da foto ${indice + 1}`
        configurarImagem(preview, imagem.previewUrl || imagem.url, imagem.nome || `Foto ${indice + 1}`)

        const identificacao = document.createElement('div')
        identificacao.className = 'imagem-admin-identificacao'

        const posicao = document.createElement('strong')
        posicao.textContent = indice === 0 ? 'Capa do imóvel' : `Foto ${indice + 1}`

        const nome = document.createElement('span')
        nome.textContent = imagem.nome || 'Imagem por URL'
        nome.title = nome.textContent
        identificacao.append(posicao, nome)

        const acoes = document.createElement('div')
        acoes.className = 'imagem-admin-acoes'

        if (indice > 0) {
            const definirCapa = document.createElement('button')
            definirCapa.type = 'button'
            definirCapa.className = 'botao-imagem-admin'
            definirCapa.textContent = 'Usar como capa'
            definirCapa.addEventListener('click', () => {
                const [selecionada] = imagensFormulario.splice(indice, 1)
                imagensFormulario.unshift(selecionada)
                renderizarGaleriaFormulario()
            })
            acoes.appendChild(definirCapa)
        }

        const remover = document.createElement('button')
        remover.type = 'button'
        remover.className = 'botao-imagem-admin remover'
        remover.textContent = 'Remover'
        remover.addEventListener('click', () => {
            if (imagem.previewUrl) URL.revokeObjectURL(imagem.previewUrl)
            imagensFormulario.splice(indice, 1)
            renderizarGaleriaFormulario()
        })
        acoes.appendChild(remover)

        item.append(preview, identificacao, acoes)
        galeria.appendChild(item)
    })

    limpar.hidden = imagensFormulario.length === 0
    ajuda.textContent = `${imagensFormulario.length} de ${MAXIMO_IMAGENS_IMOVEL} imagens. Cada arquivo pode possuir até 12 MB.`
}

function limparImagemFormulario() {
    liberarPreviewsImagens()
    imagensFormulario = []
    document.getElementById('imovel-arquivo').value = ''
    document.getElementById('imovel-imagem').value = ''
    renderizarGaleriaFormulario()
}

function adicionarArquivosImagem(arquivos) {
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    for (const arquivo of arquivos) {
        if (!arquivo) continue

        if (imagensFormulario.length >= MAXIMO_IMAGENS_IMOVEL) {
            mostrarMensagem(mensagem, `Cada imóvel pode possuir no máximo ${MAXIMO_IMAGENS_IMOVEL} imagens.`, 'erro')
            break
        }

        const extensaoConhecida = /\.(jpe?g|png|webp|heic|heif|avif|tiff?)$/i.test(arquivo.name || '')

        if (!String(arquivo.type || '').startsWith('image/') && !extensaoConhecida) {
            mostrarMensagem(mensagem, `O arquivo “${arquivo.name || 'selecionado'}” não é uma imagem válida.`, 'erro')
            continue
        }

        if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
            mostrarMensagem(mensagem, `A imagem “${arquivo.name || 'selecionada'}” ultrapassa 12 MB.`, 'erro')
            continue
        }

        const repetida = imagensFormulario.some((imagem) => imagem.arquivo &&
            imagem.arquivo.name === arquivo.name &&
            imagem.arquivo.size === arquivo.size &&
            imagem.arquivo.lastModified === arquivo.lastModified)

        if (repetida) continue

        imagensFormulario.push({
            id: proximoIdImagem++,
            tipo: 'arquivo',
            arquivo,
            previewUrl: URL.createObjectURL(arquivo),
            nome: arquivo.name || 'Imagem colada'
        })
    }

    document.getElementById('imovel-arquivo').value = ''
    renderizarGaleriaFormulario()
}

function adicionarUrlImagem() {
    const campo = document.getElementById('imovel-imagem')
    const urlInformada = campo.value.trim()
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    if (!urlInformada) return

    if (imagensFormulario.length >= MAXIMO_IMAGENS_IMOVEL) {
        mostrarMensagem(mensagem, `Cada imóvel pode possuir no máximo ${MAXIMO_IMAGENS_IMOVEL} imagens.`, 'erro')
        return
    }

    try {
        const url = new URL(urlInformada)
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
    } catch (err) {
        mostrarMensagem(mensagem, 'Informe uma URL de imagem HTTP ou HTTPS válida.', 'erro')
        return
    }

    if (!imagensFormulario.some((imagem) => imagem.url === urlInformada)) {
        imagensFormulario.push({
            id: proximoIdImagem++,
            tipo: 'url',
            url: urlInformada,
            nome: 'Imagem por URL'
        })
    }

    campo.value = ''
    renderizarGaleriaFormulario()
}

async function enviarArquivoImagem(arquivo) {
    const formulario = new FormData()
    formulario.append('imagem', arquivo)

    const resposta = await fetchAutenticado(`${API_URL}/imagens`, {
        method: 'POST',
        body: formulario
    })

    return lerResposta(resposta, 'Não foi possível enviar uma das imagens.')
}

async function apagarImagemEnviada(chave) {
    if (!chave) return

    try {
        await fetchAutenticado(`${API_URL}/imagens/${encodeURIComponent(chave)}`, {
            method: 'DELETE'
        })
    } catch (err) {
        console.error('Não foi possível limpar a imagem enviada após a falha:', err)
    }
}

function liberarPreviewVideo() {
    if (videoFormulario && videoFormulario.previewUrl) {
        URL.revokeObjectURL(videoFormulario.previewUrl)
    }
}

function renderizarVideoFormulario() {
    const bloco = document.getElementById('video-admin-preview')
    const player = document.getElementById('video-admin-player')
    const remover = document.getElementById('remover-video')
    const nome = document.getElementById('video-admin-nome')

    player.pause()
    player.removeAttribute('src')

    if (!videoFormulario) {
        player.load()
        bloco.hidden = true
        remover.hidden = true
        nome.textContent = ''
        return
    }

    player.src = videoFormulario.previewUrl || videoFormulario.url
    player.load()
    nome.textContent = videoFormulario.nome || 'Vídeo do imóvel'
    bloco.hidden = false
    remover.hidden = false
}

function limparVideoFormulario() {
    liberarPreviewVideo()
    videoFormulario = null
    document.getElementById('imovel-video-arquivo').value = ''
    document.getElementById('imovel-video-url').value = ''
    renderizarVideoFormulario()
}

function selecionarArquivoVideo(arquivo) {
    if (!arquivo) return

    const extensaoConhecida = /\.(mp4|webm|mov|m4v)$/i.test(arquivo.name || '')
    const mensagem = document.getElementById('mensagem-imoveis-admin')

    if (!String(arquivo.type || '').startsWith('video/') && !extensaoConhecida) {
        mostrarMensagem(mensagem, 'Selecione um vídeo MP4, WebM ou MOV válido.', 'erro')
        return
    }

    if (arquivo.size > TAMANHO_MAXIMO_VIDEO) {
        mostrarMensagem(mensagem, 'O vídeo deve possuir no máximo 50 MB.', 'erro')
        return
    }

    liberarPreviewVideo()
    videoFormulario = {
        tipo: 'arquivo',
        arquivo,
        previewUrl: URL.createObjectURL(arquivo),
        nome: `${arquivo.name || 'Vídeo selecionado'} — ${(arquivo.size / 1024 / 1024).toFixed(2)} MB`
    }
    document.getElementById('imovel-video-arquivo').value = ''
    document.getElementById('imovel-video-url').value = ''
    renderizarVideoFormulario()
}

function adicionarUrlVideo() {
    const campo = document.getElementById('imovel-video-url')
    const urlInformada = campo.value.trim()
    if (!urlInformada) return

    try {
        const url = new URL(urlInformada)
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
    } catch (err) {
        mostrarMensagem(document.getElementById('mensagem-imoveis-admin'), 'Informe uma URL de vídeo HTTP ou HTTPS válida.', 'erro')
        return
    }

    liberarPreviewVideo()
    videoFormulario = {
        tipo: 'url',
        url: urlInformada,
        nome: 'Vídeo por URL'
    }
    campo.value = ''
    renderizarVideoFormulario()
}

async function enviarArquivoVideo(arquivo) {
    const formulario = new FormData()
    formulario.append('video', arquivo)

    const resposta = await fetchAutenticado(`${API_URL}/videos`, {
        method: 'POST',
        body: formulario
    })

    return lerResposta(resposta, 'Não foi possível enviar o vídeo.')
}

async function apagarVideoEnviado(chave) {
    if (!chave) return

    try {
        await fetchAutenticado(`${API_URL}/videos/${encodeURIComponent(chave)}`, {
            method: 'DELETE'
        })
    } catch (err) {
        console.error('Não foi possível limpar o vídeo enviado após a falha:', err)
    }
}

const areaUploadImagem = document.getElementById('area-upload-imagem')
const campoArquivoImagem = document.getElementById('imovel-arquivo')

areaUploadImagem.addEventListener('click', () => campoArquivoImagem.click())
areaUploadImagem.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        campoArquivoImagem.click()
    }
})

;['dragenter', 'dragover'].forEach((evento) => {
    areaUploadImagem.addEventListener(evento, (event) => {
        event.preventDefault()
        areaUploadImagem.classList.add('arrastando')
    })
})

;['dragleave', 'drop'].forEach((evento) => {
    areaUploadImagem.addEventListener(evento, (event) => {
        event.preventDefault()
        areaUploadImagem.classList.remove('arrastando')
    })
})

areaUploadImagem.addEventListener('drop', (event) => {
    adicionarArquivosImagem([...event.dataTransfer.files])
})

areaUploadImagem.addEventListener('paste', (event) => {
    const arquivos = [...event.clipboardData.items]
        .filter((item) => item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean)

    if (arquivos.length > 0) {
        event.preventDefault()
        adicionarArquivosImagem(arquivos)
    }
})

campoArquivoImagem.addEventListener('change', () => {
    adicionarArquivosImagem([...campoArquivoImagem.files])
})

document.getElementById('selecionar-imagem').addEventListener('click', () => campoArquivoImagem.click())
document.getElementById('limpar-imagens').addEventListener('click', limparImagemFormulario)
document.getElementById('adicionar-url-imagem').addEventListener('click', adicionarUrlImagem)
document.getElementById('imovel-imagem').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault()
        adicionarUrlImagem()
    }
})

const areaUploadVideo = document.getElementById('area-upload-video')
const campoArquivoVideo = document.getElementById('imovel-video-arquivo')

areaUploadVideo.addEventListener('click', () => campoArquivoVideo.click())
areaUploadVideo.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        campoArquivoVideo.click()
    }
})

;['dragenter', 'dragover'].forEach((evento) => {
    areaUploadVideo.addEventListener(evento, (event) => {
        event.preventDefault()
        areaUploadVideo.classList.add('arrastando')
    })
})

;['dragleave', 'drop'].forEach((evento) => {
    areaUploadVideo.addEventListener(evento, (event) => {
        event.preventDefault()
        areaUploadVideo.classList.remove('arrastando')
    })
})

areaUploadVideo.addEventListener('drop', (event) => selecionarArquivoVideo(event.dataTransfer.files[0]))
campoArquivoVideo.addEventListener('change', () => selecionarArquivoVideo(campoArquivoVideo.files[0]))
document.getElementById('selecionar-video').addEventListener('click', () => campoArquivoVideo.click())
document.getElementById('remover-video').addEventListener('click', limparVideoFormulario)
document.getElementById('adicionar-url-video').addEventListener('click', adicionarUrlVideo)
document.getElementById('imovel-video-url').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault()
        adicionarUrlVideo()
    }
})

function resetarImovel() {
    const formulario = document.getElementById('form-imovel-admin')
    formulario.reset()
    formulario.classList.remove('modo-edicao')
    limparImagemFormulario()
    limparVideoFormulario()
    document.getElementById('imovel-admin-id').value = ''
    document.getElementById('titulo-form-imovel').textContent = 'Novo imóvel'
    document.getElementById('cancelar-imovel').hidden = true
    formulario.querySelector('button[type="submit"]').textContent = 'Salvar imóvel'
}

function obterUrlsImovel(imovel) {
    const urls = Array.isArray(imovel.imagens)
        ? imovel.imagens
            .slice()
            .sort((a, b) => Number(a.ordem) - Number(b.ordem))
            .map((imagem) => imagem.url)
            .filter(Boolean)
        : []

    if (urls.length === 0 && imovel.imagem_url) urls.push(imovel.imagem_url)
    return [...new Set(urls)]
}

function editarImovel(imovel) {
    const formulario = document.getElementById('form-imovel-admin')
    limparImagemFormulario()
    limparVideoFormulario()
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
    imagensFormulario = obterUrlsImovel(imovel).map((url) => ({
        id: proximoIdImagem++,
        tipo: 'url',
        url,
        nome: 'Imagem já salva'
    }))
    renderizarGaleriaFormulario()
    if (imovel.video && imovel.video.url) {
        videoFormulario = {
            tipo: 'url',
            url: imovel.video.url,
            nome: 'Vídeo já salvo'
        }
        renderizarVideoFormulario()
    }
    document.getElementById('imovel-destaque').checked = Boolean(imovel.destaque)
    document.getElementById('titulo-form-imovel').textContent = 'Editar imóvel'
    document.getElementById('cancelar-imovel').hidden = false
    formulario.classList.add('modo-edicao')
    formulario.querySelector('button[type="submit"]').textContent = 'Atualizar imóvel'

    const mensagem = document.getElementById('mensagem-imoveis-admin')
    mensagem.textContent = `Editando: ${imovel.titulo}`
    mensagem.className = 'mensagem-status mensagem-sucesso'
    mensagem.hidden = false

    formulario.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
        imagem_url: imagensFormulario[0] && imagensFormulario[0].url
            ? imagensFormulario[0].url
            : null,
        imagens: imagensFormulario
            .filter((imagem) => imagem.tipo === 'url')
            .map((imagem) => imagem.url),
        video_url: videoFormulario && videoFormulario.tipo === 'url'
            ? videoFormulario.url
            : null,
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
        tr.className = 'linha-card-mobile'
        const statusTd = document.createElement('td')
        statusTd.dataset.label = 'Status'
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
        acoes.dataset.label = 'Ações'
        acoes.append(
            criarBotaoTabela('Editar', 'editar', () => editarImovel(imovel)),
            criarBotaoTabela(imovel.destaque ? 'Remover destaque' : 'Destacar', 'destaque', () => atualizarImovelParcial(imovel.id, { destaque: !imovel.destaque })),
            criarBotaoTabela('Excluir', 'excluir', () => excluirImovel(imovel.id))
        )

        const idTd = celula(imovel.id)
        const tituloTd = celula(imovel.titulo)
        const categoriaTd = celula(imovel.categoriaImovel ? imovel.categoriaImovel.nome : imovel.categoria_id)
        const valorTd = celula(formatarValor(imovel.valor))
        const destaqueTd = celula(imovel.destaque ? 'Sim' : 'Não')

        idTd.dataset.label = 'ID'
        tituloTd.dataset.label = 'Imóvel'
        categoriaTd.dataset.label = 'Categoria'
        valorTd.dataset.label = 'Valor'
        destaqueTd.dataset.label = 'Destaque'

        tr.append(idTd, tituloTd, categoriaTd, valorTd, statusTd, destaqueTd, acoes)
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
    const botaoSalvar = event.currentTarget.querySelector('button[type="submit"]')
    let imagensEnviadas = []
    const imagensAoSalvar = imagensFormulario.slice()
    const arquivosPendentes = imagensAoSalvar.filter((imagem) => imagem.tipo === 'arquivo')
    const videoAoSalvar = videoFormulario
    let videoEnviado = null

    botaoSalvar.disabled = true
    botaoSalvar.textContent = arquivosPendentes.length > 0 || (videoAoSalvar && videoAoSalvar.tipo === 'arquivo')
        ? 'Enviando mídias...'
        : 'Salvando...'

    try {
        const dadosFormulario = obterDadosFormularioImovel()
        const uploadsPorId = new Map()

        for (let indice = 0; indice < arquivosPendentes.length; indice += 1) {
            botaoSalvar.textContent = `Enviando imagem ${indice + 1} de ${arquivosPendentes.length}...`
            const item = arquivosPendentes[indice]
            const upload = await enviarArquivoImagem(item.arquivo)
            uploadsPorId.set(item.id, upload)
            imagensEnviadas.push(upload)
        }

        const urlsGaleria = imagensAoSalvar.map((imagem) => {
            if (imagem.tipo === 'url') return imagem.url
            const upload = uploadsPorId.get(imagem.id)
            return upload ? upload.imagem_url : null
        }).filter(Boolean)

        dadosFormulario.imagens = urlsGaleria
        dadosFormulario.imagem_url = urlsGaleria[0] || null

        if (videoAoSalvar && videoAoSalvar.tipo === 'arquivo') {
            botaoSalvar.textContent = 'Enviando vídeo...'
            videoEnviado = await enviarArquivoVideo(videoAoSalvar.arquivo)
            dadosFormulario.video_url = videoEnviado.video_url
        } else {
            dadosFormulario.video_url = videoAoSalvar ? videoAoSalvar.url : null
        }

        botaoSalvar.textContent = 'Salvando imóvel...'

        const resposta = await fetchAutenticado(
            id ? `${API_URL}/imoveis/${id}` : `${API_URL}/imoveis`,
            { method: id ? 'PUT' : 'POST', body: JSON.stringify(dadosFormulario) }
        )
        const dados = await lerResposta(resposta, 'Não foi possível salvar o imóvel.')
        imagensEnviadas = []
        videoEnviado = null
        mostrarMensagem(mensagem, dados.message)
        resetarImovel()
        await carregarImoveisAdmin()
        await carregarDashboard()
    } catch (err) {
        await Promise.all(imagensEnviadas.map((imagem) => apagarImagemEnviada(imagem.chave)))
        if (videoEnviado && videoEnviado.chave) await apagarVideoEnviado(videoEnviado.chave)

        mostrarMensagem(mensagem, err.message, 'erro')
    } finally {
        botaoSalvar.disabled = false
        botaoSalvar.textContent = document.getElementById('imovel-admin-id').value
            ? 'Atualizar imóvel'
            : 'Salvar imóvel'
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
