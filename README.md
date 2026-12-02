# Daniela Jacomelli Imóveis

Sistema full stack para divulgação e administração de imóveis. O projeto oferece catálogo público, filtros, favoritos e carrinho locais, atendimento por WhatsApp, seleções personalizadas por link e áreas privadas para cliente, corretor e administrador.

O carrinho representa uma lista de interesse: não existem pagamento, venda, reserva automática, estoque ou entrega.

## Tecnologias

- Backend: Node.js, Express, Sequelize e MySQL
- Autenticação: JSON Web Token (JWT) e senhas protegidas com bcrypt
- Frontend: HTML5, CSS3, JavaScript puro e Fetch API
- Integrações: ViaCEP, links `wa.me` e Chart.js por CDN
- Testes automatizados: Node Test Runner, além da coleção REST Client em `backend/teste.http`

## Funcionalidades

- Cadastro de usuários com validação matemática do CPF, e-mail, telefone, senha e consulta de endereço pelo CEP
- Login persistido no `localStorage` com perfis `CLIENTE`, `CORRETOR` e `ADMIN`
- Catálogo público, detalhes, busca, filtros e ordenação de imóveis
- Favoritos persistidos no `localStorage` do navegador
- Carrinho de interesse persistido no `localStorage`, com quantidade, soma dos valores e contato centralizado
- Atendimento centralizado pelo WhatsApp `(47) 99909-4047`
- Consulta e atualização do próprio perfil, troca de senha e autoexclusão protegida
- CRUD administrativo de categorias, corretores e imóveis
- Seleção de usuário existente no cadastro administrativo de corretor
- Criação e consulta de seleções personalizadas por código exclusivo
- Painel do corretor para gerar, copiar, consultar e excluir suas seleções
- Dashboard administrativo com resumo e dois relatórios em Chart.js
- Aviso de Privacidade, Termos de Uso e confirmação obrigatória no cadastro
- Limitação de requisições, cabeçalhos de segurança e validação de URLs externas
- Galeria com até 12 imagens por imóvel, capa configurável e carrosséis no catálogo e nos detalhes
- Upload por seleção múltipla, arrastar e soltar ou colar da área de transferência
- Vídeo opcional por imóvel, enviado do dispositivo ou informado por URL direta
- CRM exclusivo do administrador para contatos, etapas do atendimento, retornos, imóveis de interesse e acesso rápido ao WhatsApp

## Estrutura

```text
Ecomerce/
├── backend/
│   ├── controller/       # Regras das rotas e respostas HTTP
│   ├── db/               # Conexão do Sequelize
│   ├── middleware/       # Autenticação e autorização de ADMIN
│   ├── models/           # Modelos e relacionamentos
│   ├── services/         # Conversão de imagens e acesso ao Storage Bucket
│   ├── index.js          # Rotas e inicialização da API
│   ├── tests/            # Testes automatizados de validação
│   ├── teste.http        # Testes funcionais executados manualmente em ordem
│   └── sync.js           # Sincronização não destrutiva das tabelas
├── frontend/
│   ├── css/              # Estilos base, formulários, painéis e dashboard
│   ├── html/             # Páginas públicas secundárias e áreas privadas
│   ├── img/              # Imagens locais
│   ├── js/               # Consumo da API e comportamento das páginas
│   └── index.html        # Página inicial
└── docs/                 # Documento de requisitos em Word e PDF
```

## Configuração do ambiente

1. Crie o banco no MySQL:

```sql
CREATE DATABASE db_imobiliaria
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

2. Dentro de `backend`, copie `.env.example` para `.env`.
3. Preencha o `.env` apenas na sua máquina:

```env
DB_NAME=db_imobiliaria
DB_USER=root
DB_PASSWORD=sua_senha_do_mysql
DB_HOST=localhost
DB_PORT=3306
PORT=3000
HOST=localhost
JWT_SECRET=um_segredo_longo_unico_e_dificil_de_adivinhar
```

O arquivo `.env` está ignorado pelo Git. Nunca coloque senha real ou o segredo JWT no código, no README ou no `.env.example`.

## Instalação e banco de dados

No terminal:

```bash
cd backend
npm install
npm run sync
```

`npm run sync` usa `sequelize.sync()` sem `force: true`: cria o que estiver ausente sem apagar as tabelas existentes.

Depois, inicie a API:

```bash
npm start
```

A resposta de `http://localhost:3000/` confirma que o backend está ativo.

## Como executar o frontend

Sirva a pasta `frontend` por um servidor HTTP local, por exemplo com a extensão Live Server do VS Code:

1. Clique com o botão direito em `frontend/index.html`.
2. Escolha **Open with Live Server**.
3. Mantenha o backend em `http://localhost:3000`.

Não abra as páginas apenas com duplo clique; um servidor local evita diferenças de origem e de caminhos entre navegadores.

## Perfis de acesso

- `CLIENTE`: é o tipo atribuído a todo cadastro público. Gerencia o próprio perfil e continua navegando pelo catálogo, favoritos e carrinho autenticado.
- `CORRETOR`: possui um registro profissional associado em `corretores` e acessa o painel de seleções.
- `ADMIN`: usa toda a navegação comum e também acessa dashboard, relatórios e CRUDs administrativos. Quando possui um perfil de corretor associado, também acessa o painel de seleções.

O primeiro administrador é criado de forma idempotente por `npm run seed:admin`, usando exclusivamente as variáveis `ADMIN_*` do ambiente. O único administrador existente não pode excluir a própria conta.

Para criar um corretor, o administrador seleciona um usuário existente e informa CRECI e WhatsApp. A API administrativa retorna apenas ID, nome, e-mail e tipo para essa seleção. O backend cria o perfil profissional e ajusta o tipo do usuário para `CORRETOR` quando necessário.

## Perfil do usuário

O perfil é sempre identificado pelo ID do JWT, sem aceitar ID de usuário enviado pelo frontend. O usuário pode atualizar nome, e-mail, CPF, telefone e CEP, trocar a senha informando a senha atual e excluir a própria conta. E-mail e CPF continuam únicos, o CPF tem seus dígitos verificadores validados e o CEP é validado novamente no ViaCEP.

Telefones e WhatsApps aceitam 10 ou 11 dígitos nacionais, ou 12/13 dígitos iniciados por `55`. Senhas devem possuir entre 8 e 72 caracteres.

A exclusão exige a senha atual e é bloqueada quando um perfil de corretor ainda possui imóveis ou seleções. Nenhuma senha é armazenada no `localStorage`.

## Seleção personalizada

1. O corretor, ou um administrador que também possua perfil de corretor, entra em `frontend/html/corretor.html`.
2. Filtra o catálogo e marca um ou mais imóveis.
3. O frontend envia somente os IDs para `POST /selecoes` com o JWT.
4. O backend identifica o corretor pelo usuário autenticado, valida os imóveis e gera um código único.
5. O painel monta um link como `selecao.html?codigo=ABC123` para ser copiado.
6. O cliente abre o link público e vê apenas os imóveis daquela seleção.

## Relatórios

O dashboard de `ADMIN` consulta endpoints protegidos para obter dados reais do MySQL:

- imóveis por categoria;
- imóveis por status;
- totais de imóveis, corretores e categorias.

O Chart.js recebe esses dados pelo `fetch()` e renderiza os gráficos no navegador. Não há valores fixos nos gráficos.

## CRM administrativo

A página `frontend/html/crm.html` é acessível apenas por usuários `ADMIN` e fica ligada ao painel administrativo pela aba **CRM**. Nela é possível cadastrar, editar, buscar, filtrar e excluir contatos, além de registrar origem, etapa do atendimento, imóvel de interesse, próximo retorno e observações.

Os cartões superiores resumem os contatos novos, retornos marcados para o dia e negociações em andamento. Cada linha permite alterar a etapa rapidamente e abrir uma conversa com o telefone do cliente no WhatsApp. Os dados ficam na tabela `crm_leads`; a tabela é criada de forma não destrutiva pelo `sequelize.sync()` no deploy.

## Carrinho, WhatsApp e favoritos

Todos os botões de atendimento usam o número principal configurado em `frontend/js/config.js`: `+55 47 99909-4047`. O frontend monta links `https://wa.me/` com mensagens relacionadas ao imóvel ou à seleção. O projeto não usa a API oficial do WhatsApp.

O sistema não realiza venda nem negociação financeira internamente: o atendimento e a negociação acontecem externamente pelo WhatsApp entre cliente e corretor.

Os favoritos armazenam apenas IDs de imóveis no `localStorage`; por isso permanecem no mesmo navegador após fechar ou atualizar a página, sem criar tabela no banco.

O carrinho usa a chave `imoveisCarrinho` e também guarda somente IDs. Ao abrir `frontend/html/carrinho.html`, os dados atuais são consultados na API. A finalização gera uma conversa com o atendimento principal, incluindo títulos, valores e links dos imóveis selecionados.

## Imagens e vídeos dos imóveis

O painel administrativo aceita até 12 imagens por imóvel, arrastadas, selecionadas de uma vez na galeria/computador ou coladas da área de transferência. A primeira foto é a capa exibida no catálogo, e o administrador pode definir qualquer outra foto como capa. O catálogo possui controles para navegar pelas fotos e a página de detalhes mostra foto principal, contador e miniaturas.

O backend valida cada arquivo, corrige a orientação, limita a imagem a 2000 × 2000 pixels, remove metadados e converte para WebP. Cada arquivo pode possuir até 12 MB. A tabela `imoveis_imagens` guarda a ordem da galeria e é criada automaticamente pelo `sequelize.sync()` no deploy.

Cada imóvel também pode possuir um vídeo MP4, WebM ou MOV de até 50 MB, enviado da galeria/computador ou informado por URL direta. O catálogo mostra apenas o selo `Com vídeo`, evitando downloads pesados, e o player aparece junto às fotos no carrossel dos detalhes. A referência fica na tabela `imoveis_videos`.

Os arquivos são armazenados em um Storage Bucket privado do Railway. O banco guarda URLs estáveis da API, que redirecionam para endereços temporários assinados do bucket. Quando imagens internas são removidas, substituídas ou o imóvel é excluído, os respectivos arquivos também são apagados. URLs externas continuam sendo aceitas como alternativa.

Crie no mesmo projeto Railway um bucket chamado `Imagens` e adicione ao serviço do backend as referências abaixo. Não é necessário liberar o bucket publicamente nem configurar CORS nele, porque o navegador envia o arquivo para a API.

Variáveis necessárias no backend:

```env
AWS_ENDPOINT_URL=${{Imagens.ENDPOINT}}
AWS_ACCESS_KEY_ID=${{Imagens.ACCESS_KEY_ID}}
AWS_SECRET_ACCESS_KEY=${{Imagens.SECRET_ACCESS_KEY}}
AWS_S3_BUCKET_NAME=${{Imagens.BUCKET}}
AWS_DEFAULT_REGION=${{Imagens.REGION}}
AWS_S3_URL_STYLE=virtual
```

Substitua `Imagens` pelo nome exato do bucket no Railway. As credenciais nunca devem ser colocadas no GitHub.

## Privacidade e segurança

O cadastro exige que o visitante confirme a leitura do Aviso de Privacidade e dos Termos de Uso. As páginas ficam em `frontend/html/privacidade.html` e `frontend/html/termos.html`. O texto deve ser revisado pela responsável pelo negócio e, quando necessário, por assessoria jurídica.

A API utiliza Helmet, limites de payload e limitação de requisições gerais e de autenticação. Em produção, `JWT_SECRET` precisa possuir ao menos 32 caracteres. O frontend publicado pela Vercel aplica CSP, política de permissões e proteções contra enquadramento e interpretação incorreta de conteúdo.

## Novos endpoints de conta e administração

- `PATCH /usuarios/perfil`: atualiza somente a conta identificada pelo JWT.
- `PATCH /usuarios/perfil/senha`: valida a senha atual e grava um novo hash bcrypt.
- `DELETE /usuarios/perfil`: valida a senha, os relacionamentos e exclui a própria conta.
- `GET /usuarios/admin-opcoes`: lista somente ID, nome, e-mail e tipo para `ADMIN`.
- `POST /imagens`: recebe uma imagem de `ADMIN`, converte e armazena no bucket.
- `GET /imagens/:chave`: redireciona para a imagem temporária assinada.
- `DELETE /imagens/:chave`: remove um upload não utilizado.
- `POST /videos`: recebe e armazena o vídeo de um imóvel para `ADMIN`.
- `GET /videos/:chave`: redireciona para o vídeo temporário assinado.
- `DELETE /videos/:chave`: remove um vídeo não utilizado.
- `GET /crm/leads`: lista os contatos do CRM para `ADMIN`.
- `POST /crm/leads`: cadastra um contato no CRM para `ADMIN`.
- `PATCH /crm/leads/:id`: atualiza dados ou a etapa de um contato para `ADMIN`.
- `DELETE /crm/leads/:id`: exclui um contato do CRM para `ADMIN`.

## Testes

Execute os testes automatizados dentro de `backend`:

```bash
npm test
```

Use `backend/teste.http` na ordem indicada no próprio arquivo. Após cada cadastro ou login, copie os tokens e IDs retornados para as variáveis no início do arquivo. A coleção segue o fluxo completo de cliente, administrador, corretor, imóveis e seleções.

## Publicação no Railway

Configure o serviço da API com a pasta raiz `/backend` e adicione um MySQL no mesmo projeto. O arquivo `railway.json` inicia a aplicação, executa `npm run seed:admin` antes de cada deploy e usa `/health` como healthcheck.

As variáveis `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME` devem referenciar as variáveis do serviço MySQL. Configure também `HOST=0.0.0.0`, `JWT_SECRET`, `NODE_ENV=production` e, depois da publicação do frontend, `FRONTEND_URL`.

O primeiro deploy exige as variáveis `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_CPF`, `ADMIN_PHONE`, `ADMIN_CEP`, `ADMIN_STREET`, `ADMIN_NEIGHBORHOOD` e `ADMIN_CITY`. O script cria apenas o primeiro administrador e não altera sua senha em deploys posteriores. Depois do primeiro acesso e da troca de senha, `ADMIN_PASSWORD` pode ser removida do Railway.

Para uso profissional, mantenha um plano que não suspenda os serviços por falta de créditos e configure backups diários e semanais no volume do MySQL.

## Publicação na Vercel

O projeto da Vercel usa `frontend` como diretório raiz, preset `Other`, sem comando de build e com diretório de saída `.`. O arquivo `frontend/vercel.json` adiciona os cabeçalhos de segurança. Depois de cada push na branch `main`, a Vercel publica automaticamente a nova versão.

## Documentação

- [Requisitos do Sistema em Word](docs/Requisitos%20do%20Sistema.docx)
- [Requisitos do Sistema em PDF](docs/Requisitos%20do%20Sistema.pdf)
- [Diagrama de Classes](docs/diagramas/diagrama-classes.png)
- [Diagrama de Casos de Uso](docs/diagramas/diagrama-casos-de-uso.png)
