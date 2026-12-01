const formLogin = document.getElementById('form-login')
const mensagemLogin = document.getElementById('mensagem-login')
const btnLogin = document.getElementById('btn-login')

formLogin.addEventListener('submit', async (event) => {
    event.preventDefault()

    btnLogin.disabled = true
    btnLogin.textContent = 'Entrando...'
    mensagemLogin.hidden = true

    const dados = {
        email: formLogin.email.value.trim(),
        senha: formLogin.senha.value
    }

    try {
        const resposta = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        })
        const resultado = await resposta.json()

        if (!resposta.ok) {
            throw new Error(resultado.message || 'Não foi possível realizar o login.')
        }

        salvarSessao(resultado.token, resultado.usuario)
        mostrarMensagem(mensagemLogin, 'Login realizado com sucesso! Redirecionando...')
        window.location.replace('../index.html')
    } catch (err) {
        mostrarMensagem(mensagemLogin, err.message, 'erro')
    } finally {
        btnLogin.disabled = false
        btnLogin.textContent = 'Entrar'
    }
})
