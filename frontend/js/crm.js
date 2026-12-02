protegerPagina(['ADMIN'])

const ETAPAS_CRM = {
    NOVO: 'Novo',
    CONTATO: 'Em contato',
    VISITA: 'Visita',
    NEGOCIACAO: 'Negociação',
    CONCLUIDO: 'Concluído',
    PERDIDO: 'Perdido'
}

const ORIGENS_CRM = {
    WHATSAPP: 'WhatsApp',
    SITE: 'Site',
    INDICACAO: 'Indicação',
    REDES_SOCIAIS: 'Redes sociais',
    OUTRO: 'Outro'
}

const estadoCrm = {
    contatos: [],
    imoveis: []
}

const formulario = document.getElementById('form-crm')
const mensagem = document.getElementById('mensagem-crm')
const corpoTabela = document.getElementById('lista-contatos-crm')
const campoBusca = document.getElementById('busca-crm')
const filtroEtapa = document.getElementById('filtro-etapa-crm')
const filtroRetorno = document.getElementById('filtro-retorno-crm')

function hojeIso() {
    const agora = new Date()
    const ano = agora.getFullYear()
    const mes = String(agora.getMonth() + 1).padStart(2, '0')
    const dia = String(agora.getDate()).padStart(2, '0')
    return `${ano}-${mes}-${dia}`
}

async function lerResposta(resposta, mensagemPadrao) {
    const dados = await resposta.json().catch(() => ({}))
    if (!resposta.ok) throw new Error(dados.message || mensagemPadrao)
    return dados
}

function ocultarMensagem() {
    mensagem.hidden = true
}

function textoNormalizado(valor) {
    return String(valor || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
}

function formatarTelefone(telefone) {
    let digitos = String(telefone || '').replace(/\D/g, '')
    if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
        digitos = digitos.slice(2)
    }

    if (digitos.length === 11) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
    }

    if (digitos.length === 10) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
    }

    return telefone || '—'
}

function linkWhatsAppContato(contato) {
    let telefone = String(contato.telefone || '').replace(/\D/g, '')
    if (!telefone.startsWith('55')) telefone = `55${telefone}`

    const imovel = contato.imovelInteresse?.titulo
    const complemento = imovel ? ` sobre o imóvel ${imovel}` : ''
    const texto = `Olá, ${contato.nome}! Estou entrando em contato para continuarmos seu atendimento${complemento}.`
    return `https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`
}

function formatarData(dataIso) {
    if (!dataIso) return 'Sem data'
    return new Date(`${dataIso}T12:00:00`).toLocaleDateString('pt-BR')
}

function preencherResumo() {
    const hoje = hojeIso()
    document.getElementById('crm-total').textContent = estadoCrm.contatos.length
    document.getElementById('crm-novos').textContent = estadoCrm.contatos.filter((item) => item.etapa === 'NOVO').length
    document.getElementById('crm-retornos-hoje').textContent = estadoCrm.contatos.filter((item) => item.proximo_contato === hoje).length
    document.getElementById('crm-negociacoes').textContent = estadoCrm.contatos.filter((item) => item.etapa === 'NEGOCIACAO').length
    document.getElementById('resumo-crm').hidden = false
}

function contatosFiltrados() {
    const busca = textoNormalizado(campoBusca.value.trim())
    const etapa = filtroEtapa.value
    const retorno = filtroRetorno.value
    const hoje = hojeIso()

    return estadoCrm.contatos.filter((contato) => {
        const textoContato = textoNormalizado([
            contato.nome,
            contato.telefone,
            contato.email,
            contato.imovelInteresse?.titulo
        ].join(' '))

        if (busca && !textoContato.includes(busca)) return false
        if (etapa && contato.etapa !== etapa) return false

        if (retorno === 'ATRASADO' && (!contato.proximo_contato || contato.proximo_contato >= hoje)) return false
        if (retorno === 'HOJE' && contato.proximo_contato !== hoje) return false
        if (retorno === 'PROXIMOS' && (!contato.proximo_contato || contato.proximo_contato <= hoje)) return false
        if (retorno === 'SEM_DATA' && contato.proximo_contato) return false

        return true
    })
}

function criarCelula() {
    return document.createElement('td')
}

function criarBotaoTabela(texto, classe, acao) {
    const botao = document.createElement('button')
    botao.type = 'button'
    botao.className = `botao-tabela ${classe}`
    botao.textContent = texto
    botao.addEventListener('click', acao)
    return botao
}

async function atualizarEtapa(contato, novaEtapa, seletor) {
    seletor.disabled = true

    try {
        const resposta = await fetchAutenticado(`${API_URL}/crm/leads/${contato.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ etapa: novaEtapa })
        })
        const resultado = await lerResposta(resposta, 'Não foi possível atualizar a etapa.')
        substituirContato(resultado.dados)
        mostrarMensagem(mensagem, 'Etapa atualizada com sucesso.')
    } catch (err) {
        seletor.value = contato.etapa
        mostrarMensagem(mensagem, err.message, 'erro')
    } finally {
        seletor.disabled = false
    }
}

function criarLinhaContato(contato) {
    const linha = document.createElement('tr')
    linha.className = 'linha-card-mobile'

    const contatoCelula = criarCelula()
    contatoCelula.dataset.label = 'Contato'
    const nome = document.createElement('strong')
    nome.className = 'crm-contato-nome'
    nome.textContent = contato.nome
    const telefone = document.createElement('span')
    telefone.className = 'crm-contato-detalhe'
    telefone.textContent = formatarTelefone(contato.telefone)
    contatoCelula.append(nome, telefone)

    if (contato.email) {
        const email = document.createElement('span')
        email.className = 'crm-contato-detalhe'
        email.textContent = contato.email
        contatoCelula.appendChild(email)
    }

    if (contato.observacoes) {
        contatoCelula.title = contato.observacoes
        const observacao = document.createElement('small')
        observacao.className = 'crm-observacao-resumo'
        observacao.textContent = contato.observacoes
        contatoCelula.appendChild(observacao)
    }

    const etapaCelula = criarCelula()
    etapaCelula.dataset.label = 'Etapa'
    const seletorEtapa = document.createElement('select')
    seletorEtapa.className = `select-tabela etapa-${contato.etapa.toLowerCase()}`
    seletorEtapa.setAttribute('aria-label', `Etapa do atendimento de ${contato.nome}`)
    Object.entries(ETAPAS_CRM).forEach(([valor, rotulo]) => {
        const opcao = document.createElement('option')
        opcao.value = valor
        opcao.textContent = rotulo
        opcao.selected = contato.etapa === valor
        seletorEtapa.appendChild(opcao)
    })
    seletorEtapa.addEventListener('change', () => atualizarEtapa(contato, seletorEtapa.value, seletorEtapa))
    etapaCelula.appendChild(seletorEtapa)

    const origemCelula = criarCelula()
    origemCelula.dataset.label = 'Origem'
    origemCelula.textContent = ORIGENS_CRM[contato.origem] || contato.origem

    const imovelCelula = criarCelula()
    imovelCelula.dataset.label = 'Imóvel'
    if (contato.imovelInteresse) {
        const linkImovel = document.createElement('a')
        linkImovel.className = 'link-imovel-crm'
        linkImovel.href = `./detalhes.html?id=${contato.imovelInteresse.id}`
        linkImovel.textContent = contato.imovelInteresse.titulo
        linkImovel.target = '_blank'
        linkImovel.rel = 'noopener'
        imovelCelula.appendChild(linkImovel)
    } else {
        imovelCelula.textContent = 'Não definido'
    }

    const dataCelula = criarCelula()
    dataCelula.dataset.label = 'Próximo contato'
    const data = document.createElement('span')
    const hoje = hojeIso()
    const atendimentoAberto = !['CONCLUIDO', 'PERDIDO'].includes(contato.etapa)
    data.className = 'data-retorno-crm'
    if (atendimentoAberto && contato.proximo_contato && contato.proximo_contato < hoje) data.classList.add('atrasado')
    if (atendimentoAberto && contato.proximo_contato === hoje) data.classList.add('hoje')
    data.textContent = formatarData(contato.proximo_contato)
    dataCelula.appendChild(data)

    const acoesCelula = criarCelula()
    acoesCelula.className = 'acoes-tabela acoes-crm'
    acoesCelula.dataset.label = 'Ações'
    const whatsapp = document.createElement('a')
    whatsapp.className = 'botao-tabela whatsapp'
    whatsapp.href = linkWhatsAppContato(contato)
    whatsapp.target = '_blank'
    whatsapp.rel = 'noopener'
    whatsapp.textContent = 'WhatsApp'
    acoesCelula.append(
        whatsapp,
        criarBotaoTabela('Editar', 'editar', () => editarContato(contato)),
        criarBotaoTabela('Excluir', 'excluir', () => excluirContato(contato))
    )

    linha.append(contatoCelula, etapaCelula, origemCelula, imovelCelula, dataCelula, acoesCelula)
    return linha
}

function renderizarContatos() {
    const contatos = contatosFiltrados()
    corpoTabela.replaceChildren()

    if (contatos.length === 0) {
        const linha = document.createElement('tr')
        const celula = document.createElement('td')
        celula.colSpan = 6
        celula.className = 'tabela-vazia'
        celula.textContent = estadoCrm.contatos.length === 0
            ? 'Nenhum contato foi cadastrado no CRM.'
            : 'Nenhum contato corresponde aos filtros.'
        linha.appendChild(celula)
        corpoTabela.appendChild(linha)
    } else {
        contatos.forEach((contato) => corpoTabela.appendChild(criarLinhaContato(contato)))
    }

    document.getElementById('quantidade-crm').textContent = `${contatos.length} ${contatos.length === 1 ? 'contato' : 'contatos'}`
    preencherResumo()
}

function preencherImoveis() {
    const seletor = document.getElementById('crm-imovel')
    const valorAtual = seletor.value
    seletor.replaceChildren()

    const opcaoVazia = document.createElement('option')
    opcaoVazia.value = ''
    opcaoVazia.textContent = 'Nenhum imóvel definido'
    seletor.appendChild(opcaoVazia)

    estadoCrm.imoveis
        .slice()
        .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))
        .forEach((imovel) => {
            const opcao = document.createElement('option')
            opcao.value = imovel.id
            opcao.textContent = `${imovel.titulo} (${imovel.status.toLowerCase()})`
            seletor.appendChild(opcao)
        })

    seletor.value = valorAtual
}

function dadosFormulario() {
    return {
        nome: document.getElementById('crm-nome').value,
        telefone: document.getElementById('crm-telefone').value,
        email: document.getElementById('crm-email').value,
        origem: document.getElementById('crm-origem').value,
        etapa: document.getElementById('crm-etapa').value,
        proximo_contato: document.getElementById('crm-proximo-contato').value,
        imovel_id: document.getElementById('crm-imovel').value,
        observacoes: document.getElementById('crm-observacoes').value
    }
}

function limparFormulario() {
    formulario.reset()
    formulario.classList.remove('modo-edicao')
    document.getElementById('crm-id').value = ''
    document.getElementById('crm-origem').value = 'WHATSAPP'
    document.getElementById('crm-etapa').value = 'NOVO'
    document.getElementById('titulo-form-crm').textContent = 'Novo atendimento'
    document.getElementById('salvar-crm').textContent = 'Salvar contato'
    document.getElementById('cancelar-crm').hidden = true
}

function editarContato(contato) {
    document.getElementById('crm-id').value = contato.id
    document.getElementById('crm-nome').value = contato.nome
    document.getElementById('crm-telefone').value = contato.telefone
    document.getElementById('crm-email').value = contato.email || ''
    document.getElementById('crm-origem').value = contato.origem
    document.getElementById('crm-etapa').value = contato.etapa
    document.getElementById('crm-proximo-contato').value = contato.proximo_contato || ''
    document.getElementById('crm-imovel').value = contato.imovel_id || ''
    document.getElementById('crm-observacoes').value = contato.observacoes || ''
    document.getElementById('titulo-form-crm').textContent = 'Editar atendimento'
    document.getElementById('salvar-crm').textContent = 'Atualizar contato'
    document.getElementById('cancelar-crm').hidden = false
    formulario.classList.add('modo-edicao')
    mostrarMensagem(mensagem, `Editando o atendimento de ${contato.nome}.`)
    formulario.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function substituirContato(contatoAtualizado) {
    const indice = estadoCrm.contatos.findIndex((item) => Number(item.id) === Number(contatoAtualizado.id))
    if (indice >= 0) estadoCrm.contatos[indice] = contatoAtualizado
    else estadoCrm.contatos.unshift(contatoAtualizado)
    renderizarContatos()
}

async function excluirContato(contato) {
    if (!window.confirm(`Excluir o contato de ${contato.nome}?`)) return

    try {
        const resposta = await fetchAutenticado(`${API_URL}/crm/leads/${contato.id}`, { method: 'DELETE' })
        const resultado = await lerResposta(resposta, 'Não foi possível excluir o contato.')
        estadoCrm.contatos = estadoCrm.contatos.filter((item) => Number(item.id) !== Number(contato.id))
        if (Number(document.getElementById('crm-id').value) === Number(contato.id)) limparFormulario()
        renderizarContatos()
        mostrarMensagem(mensagem, resultado.message)
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const id = document.getElementById('crm-id').value
    const botao = document.getElementById('salvar-crm')
    botao.disabled = true

    try {
        const resposta = await fetchAutenticado(`${API_URL}/crm/leads${id ? `/${id}` : ''}`, {
            method: id ? 'PATCH' : 'POST',
            body: JSON.stringify(dadosFormulario())
        })
        const resultado = await lerResposta(resposta, 'Não foi possível salvar o contato.')
        substituirContato(resultado.dados)
        limparFormulario()
        mostrarMensagem(mensagem, resultado.message)
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    } finally {
        botao.disabled = false
    }
})

document.getElementById('cancelar-crm').addEventListener('click', limparFormulario)
document.getElementById('limpar-filtros-crm').addEventListener('click', () => {
    document.getElementById('filtros-crm').reset()
    renderizarContatos()
})

campoBusca.addEventListener('input', renderizarContatos)
filtroEtapa.addEventListener('change', renderizarContatos)
filtroRetorno.addEventListener('change', renderizarContatos)
document.getElementById('filtros-crm').addEventListener('submit', (evento) => evento.preventDefault())

async function carregarCrm() {
    try {
        const [respostaContatos, respostaImoveis] = await Promise.all([
            fetchAutenticado(`${API_URL}/crm/leads`),
            fetch(`${API_URL}/imoveis`)
        ])

        const [contatos, imoveis] = await Promise.all([
            lerResposta(respostaContatos, 'Não foi possível carregar os contatos.'),
            lerResposta(respostaImoveis, 'Não foi possível carregar os imóveis.')
        ])

        estadoCrm.contatos = contatos
        estadoCrm.imoveis = imoveis
        preencherImoveis()
        renderizarContatos()
        ocultarMensagem()
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    }
}

carregarCrm()
