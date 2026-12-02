const formCadastro = document.getElementById('form-cadastro')
const mensagemCadastro = document.getElementById('mensagem-cadastro')
const btnCadastro = document.getElementById('btn-cadastro')
const campoCep = document.getElementById('cep')

function limparEnderecoVisual() {
    document.getElementById('rua').value = ''
    document.getElementById('bairro').value = ''
    document.getElementById('cidade').value = ''
}

async function preencherEnderecoVisual() {
    const cep = campoCep.value.replace(/\D/g, '')
    limparEnderecoVisual()

    if (cep.length !== 8) return

    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const endereco = await resposta.json()

        if (!resposta.ok || endereco.erro) return

        document.getElementById('rua').value = endereco.logradouro || 'Não informado pelo CEP'
        document.getElementById('bairro').value = endereco.bairro || 'Não informado pelo CEP'
        document.getElementById('cidade').value = endereco.localidade || ''
    } catch (err) {
        console.error('Não foi possível preencher o endereço visualmente:', err)
    }
}

campoCep.addEventListener('blur', preencherEnderecoVisual)

formCadastro.addEventListener('submit', async (event) => {
    event.preventDefault()

    btnCadastro.disabled = true
    btnCadastro.textContent = 'Cadastrando...'
    mensagemCadastro.hidden = true

    const dados = {
        nome: formCadastro.nome.value.trim(),
        email: formCadastro.email.value.trim(),
        senha: formCadastro.senha.value,
        cpf: formCadastro.cpf.value,
        telefone: formCadastro.telefone.value.trim(),
        cep: formCadastro.cep.value,
        aceite_privacidade: document.getElementById('aceite-privacidade').checked
    }

    try {
        const resposta = await fetch(`${API_URL}/usuarios`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        })
        const resultado = await resposta.json()

        if (!resposta.ok) {
            throw new Error(resultado.message || 'Não foi possível realizar o cadastro.')
        }

        mostrarMensagem(mensagemCadastro, `${resultado.message} Agora você já pode entrar.`)
        formCadastro.reset()
        limparEnderecoVisual()
    } catch (err) {
        mostrarMensagem(mensagemCadastro, err.message, 'erro')
    } finally {
        btnCadastro.disabled = false
        btnCadastro.textContent = 'Criar conta'
    }
})
