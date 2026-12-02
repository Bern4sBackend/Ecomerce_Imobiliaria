protegerPagina()

const statusPerfil = document.getElementById('status-perfil')
const perfilDados = document.getElementById('perfil-dados')
const usuarioLocal = obterUsuarioLogado()
let perfilOriginal = null

const linkPainel = document.getElementById('link-painel')

if (usuarioLocal) {
    linkPainel.href = paginaInicialDoUsuario(usuarioLocal.tipo)
    linkPainel.hidden = usuarioLocal.tipo === 'CLIENTE'
} else {
    linkPainel.hidden = true
}

configurarLogout()

function preencherFormularioPerfil(dados) {
    document.getElementById('perfil-nome').value = dados.nome || ''
    document.getElementById('perfil-email').value = dados.email || ''
    document.getElementById('perfil-cpf').value = dados.cpf || ''
    document.getElementById('perfil-telefone').value = dados.telefone || ''
    document.getElementById('perfil-cep').value = dados.cep || ''
    document.getElementById('perfil-rua').value = dados.rua || ''
    document.getElementById('perfil-bairro').value = dados.bairro || ''
    document.getElementById('perfil-cidade').value = dados.cidade || ''
    document.getElementById('perfil-tipo').textContent = dados.tipo || ''
}

async function carregarPerfil() {
    try {
        const resposta = await fetchAutenticado(`${API_URL}/usuarios/perfil`)
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.message || 'Não foi possível carregar o perfil.')

        perfilOriginal = { ...dados }
        preencherFormularioPerfil(perfilOriginal)
        statusPerfil.hidden = true
        perfilDados.hidden = false
    } catch (err) {
        mostrarMensagem(statusPerfil, err.message, 'erro')
    }
}

async function atualizarEnderecoVisual() {
    const cep = document.getElementById('perfil-cep').value.replace(/\D/g, '')
    if (cep.length !== 8) return

    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const endereco = await resposta.json()
        if (!resposta.ok || endereco.erro) return

        document.getElementById('perfil-rua').value = endereco.logradouro || ''
        document.getElementById('perfil-bairro').value = endereco.bairro || ''
        document.getElementById('perfil-cidade').value = endereco.localidade || ''
    } catch (err) {
        console.error('Não foi possível preencher o endereço visualmente:', err)
    }
}

document.getElementById('perfil-cep').addEventListener('blur', atualizarEnderecoVisual)

document.getElementById('btn-cancelar-perfil').addEventListener('click', () => {
    if (perfilOriginal) preencherFormularioPerfil(perfilOriginal)
    document.getElementById('mensagem-dados').hidden = true
})

document.getElementById('form-perfil').addEventListener('submit', async (event) => {
    event.preventDefault()
    const botao = document.getElementById('btn-salvar-perfil')
    const mensagem = document.getElementById('mensagem-dados')
    mensagem.hidden = true

    const valoresAtuais = {
        nome: document.getElementById('perfil-nome').value.trim(),
        email: document.getElementById('perfil-email').value.trim().toLowerCase(),
        cpf: document.getElementById('perfil-cpf').value.replace(/\D/g, ''),
        telefone: document.getElementById('perfil-telefone').value.trim(),
        cep: document.getElementById('perfil-cep').value.replace(/\D/g, '')
    }
    const dados = {}

    Object.entries(valoresAtuais).forEach(([campo, valor]) => {
        let original = String(perfilOriginal[campo] || '').trim()

        if (campo === 'cpf' || campo === 'cep') {
            original = original.replace(/\D/g, '')
        } else if (campo === 'email') {
            original = original.toLowerCase()
        }

        const comparado = campo === 'email' ? valor.toLowerCase() : valor

        if (comparado !== original) dados[campo] = valor
    })

    if (Object.keys(dados).length === 0) {
        mostrarMensagem(mensagem, 'Nenhuma alteração foi feita.')
        return
    }

    botao.disabled = true
    botao.textContent = 'Salvando...'

    try {
        const resposta = await fetchAutenticado(`${API_URL}/usuarios/perfil`, {
            method: 'PATCH',
            body: JSON.stringify(dados)
        })
        const resultado = await resposta.json()
        if (!resposta.ok) throw new Error(resultado.message || 'Não foi possível atualizar o perfil.')

        perfilOriginal = { ...resultado.usuario }
        preencherFormularioPerfil(perfilOriginal)
        atualizarUsuarioLocal(resultado.usuario)
        mostrarMensagem(mensagem, resultado.message)
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    } finally {
        botao.disabled = false
        botao.textContent = 'Salvar alterações'
    }
})

document.getElementById('form-senha').addEventListener('submit', async (event) => {
    event.preventDefault()
    const formulario = event.currentTarget
    const botao = document.getElementById('btn-alterar-senha')
    const mensagem = document.getElementById('mensagem-senha')
    botao.disabled = true
    botao.textContent = 'Alterando...'
    mensagem.hidden = true

    const dados = {
        senhaAtual: document.getElementById('senha-atual').value,
        novaSenha: document.getElementById('nova-senha').value,
        confirmacaoSenha: document.getElementById('confirmacao-senha').value
    }

    try {
        const resposta = await fetchAutenticado(`${API_URL}/usuarios/perfil/senha`, {
            method: 'PATCH',
            body: JSON.stringify(dados)
        })
        const resultado = await resposta.json()
        if (!resposta.ok) throw new Error(resultado.message || 'Não foi possível alterar a senha.')

        formulario.reset()
        mostrarMensagem(mensagem, resultado.message)
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
    } finally {
        botao.disabled = false
        botao.textContent = 'Alterar senha'
    }
})

document.getElementById('form-exclusao').addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!window.confirm('Esta ação é permanente. Deseja realmente excluir sua conta?')) return

    const botao = document.getElementById('btn-excluir-conta')
    const mensagem = document.getElementById('mensagem-exclusao')
    botao.disabled = true
    botao.textContent = 'Excluindo...'
    mensagem.hidden = true

    try {
        const resposta = await fetchAutenticado(`${API_URL}/usuarios/perfil`, {
            method: 'DELETE',
            body: JSON.stringify({ senhaAtual: document.getElementById('senha-exclusao').value })
        })
        const resultado = await resposta.json()
        if (!resposta.ok) throw new Error(resultado.message || 'Não foi possível excluir a conta.')

        limparSessao()
        window.location.replace('../index.html')
    } catch (err) {
        mostrarMensagem(mensagem, err.message, 'erro')
        botao.disabled = false
        botao.textContent = 'Excluir minha conta'
    }
})

carregarPerfil()
