const CHAVE_TOKEN = 'tokenSistemaImobiliario'
const CHAVE_USUARIO = 'usuarioSistemaImobiliario'

function obterToken() {
    return localStorage.getItem(CHAVE_TOKEN)
}

function obterUsuarioLogado() {
    try {
        const usuario = JSON.parse(localStorage.getItem(CHAVE_USUARIO))
        return usuario && usuario.id && usuario.tipo ? usuario : null
    } catch (err) {
        console.error('Não foi possível ler os dados do usuário:', err)
        return null
    }
}

function salvarSessao(token, usuario) {
    const dadosBasicos = {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.tipo,
        possuiPerfilCorretor: Boolean(usuario.possuiPerfilCorretor)
    }

    localStorage.setItem(CHAVE_TOKEN, token)
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(dadosBasicos))
}

function atualizarUsuarioLocal(dados) {
    const atual = obterUsuarioLogado()
    if (!atual) return

    localStorage.setItem(CHAVE_USUARIO, JSON.stringify({
        ...atual,
        nome: dados.nome || atual.nome,
        email: dados.email || atual.email,
        tipo: dados.tipo || atual.tipo
    }))
}

function limparSessao() {
    localStorage.removeItem(CHAVE_TOKEN)
    localStorage.removeItem(CHAVE_USUARIO)
}

function caminhoPaginaAutenticacao(nomeArquivo) {
    const estaNaPastaHtml = window.location.pathname.replace(/\\/g, '/').includes('/html/')
    return estaNaPastaHtml ? `./${nomeArquivo}` : `./html/${nomeArquivo}`
}

function paginaInicialDoUsuario(tipo) {
    if (tipo === 'ADMIN') return caminhoPaginaAutenticacao('admin.html')
    if (tipo === 'CORRETOR') return caminhoPaginaAutenticacao('corretor.html')
    return caminhoPaginaAutenticacao('perfil.html')
}

function protegerPagina(tiposPermitidos) {
    const token = obterToken()
    const usuario = obterUsuarioLogado()

    if (!token || !usuario) {
        limparSessao()
        window.location.replace(caminhoPaginaAutenticacao('login.html'))
        return false
    }

    if (Array.isArray(tiposPermitidos) && !tiposPermitidos.includes(usuario.tipo)) {
        window.location.replace(paginaInicialDoUsuario(usuario.tipo))
        return false
    }

    return true
}

function protegerPaginaCorretor() {
    if (!protegerPagina(['CORRETOR', 'ADMIN'])) {
        return false
    }

    const usuario = obterUsuarioLogado()

    if (!usuario || !usuario.possuiPerfilCorretor) {
        window.location.replace(paginaInicialDoUsuario(usuario?.tipo || 'CLIENTE'))
        return false
    }

    return true
}

async function fetchAutenticado(url, opcoes = {}) {
    const headers = new Headers(opcoes.headers || {})
    headers.set('Authorization', `Bearer ${obterToken()}`)

    const corpoEhFormulario = typeof FormData !== 'undefined' && opcoes.body instanceof FormData

    if (opcoes.body && !corpoEhFormulario && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
    }

    const resposta = await fetch(url, { ...opcoes, headers: headers })

    if (resposta.status === 401) {
        limparSessao()
        window.location.replace(caminhoPaginaAutenticacao('login.html'))
    }

    return resposta
}

function configurarLogout() {
    document.querySelectorAll('[data-logout]').forEach((botao) => {
        botao.addEventListener('click', () => {
            limparSessao()
            window.location.href = caminhoPaginaAutenticacao('login.html')
        })
    })
}

function configurarNavegacaoPublica() {
    const token = obterToken()
    const usuario = obterUsuarioLogado()

    if (!token || !usuario) return

    document.querySelectorAll('.navegacao:not(.navegacao-privada)').forEach((navegacao) => {
        const linkLogin = [...navegacao.querySelectorAll('a')].find((link) => {
            return link.getAttribute('href')?.endsWith('login.html')
        })

        if (!linkLogin) return

        linkLogin.href = caminhoPaginaAutenticacao('perfil.html')
        linkLogin.textContent = 'Perfil'
        linkLogin.removeAttribute('aria-current')

        if (usuario.tipo === 'ADMIN') {
            const linkPainel = document.createElement('a')
            linkPainel.href = paginaInicialDoUsuario('ADMIN')
            linkPainel.textContent = usuario.tipo === 'ADMIN' ? 'Administração' : 'Seleções'
            navegacao.insertBefore(linkPainel, linkLogin)
        }

        if (usuario.possuiPerfilCorretor) {
            const linkSelecoes = document.createElement('a')
            linkSelecoes.href = caminhoPaginaAutenticacao('corretor.html')
            linkSelecoes.textContent = 'Seleções'
            navegacao.insertBefore(linkSelecoes, linkLogin)
        }

        const botaoSair = document.createElement('button')
        botaoSair.className = 'botao-sair'
        botaoSair.type = 'button'
        botaoSair.dataset.logout = ''
        botaoSair.textContent = 'Sair'
        navegacao.appendChild(botaoSair)
    })

}

function configurarLinksPrivados() {
    const usuario = obterUsuarioLogado()
    if (!usuario) return

    document.querySelectorAll('[data-requer-perfil-corretor]').forEach((link) => {
        link.hidden = !usuario.possuiPerfilCorretor
    })

    document.querySelectorAll('[data-somente-admin]').forEach((link) => {
        link.hidden = usuario.tipo !== 'ADMIN'
    })
}

function configurarNavegacao() {
    configurarNavegacaoPublica()
    configurarLinksPrivados()
    configurarLogout()
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', configurarNavegacao)
} else {
    configurarNavegacao()
}

function mostrarMensagem(elemento, mensagem, tipo = 'sucesso') {
    elemento.textContent = mensagem
    elemento.className = tipo === 'erro'
        ? 'mensagem-status mensagem-erro'
        : 'mensagem-status mensagem-sucesso'
    elemento.hidden = false
}
