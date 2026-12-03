# UNIPVCShare

[🇬🇧 English](README.md) | 🇵🇹 Português

Aplicação web para estudantes do IPVC **partilharem, emprestarem, trocarem ou oferecerem materiais académicos** (manuais, apontamentos, calculadoras, etc.), com chat para combinar as trocas.

Projeto da unidade curricular de Integração de Sistemas (UNIPVC / ESTG).

---

## 1. Tecnologias

| Parte | Tecnologia |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind CSS v3 |
| Backend | Node.js + Express |
| Base de dados | Supabase (PostgreSQL), acedida com a biblioteca `pg` |
| Autenticação | JWT (`jsonwebtoken`) + passwords encriptadas (`bcryptjs`) |
| Chat em tempo real | Socket.IO |
| Imagens | Cloudinary (upload com `multer`) |

---

## 2. O que instalar (cada membro do grupo)

| Ferramenta | Para quê | Verificar |
|---|---|---|
| Node.js (versão LTS) | correr backend e frontend (inclui o `npm`) | `node -v` e `npm -v` |
| Git | controlo de versões | `git --version` |
| VS Code | editor (recomendado) | – |
| Postman (opcional) | testar a API sem o frontend | – |

Não é preciso instalar PostgreSQL: a base de dados está no Supabase.

Contas:
- **GitHub:** repositório partilhado (os 3 como colaboradores).
- **Supabase:** a base de dados do projeto já está criada e configurada. Os membros **não** precisam de conta no Supabase.
- **Cloudinary:** guardar as imagens. Por Configurar
---

## 3. Estrutura do repositório

```
UNIPVCShare/
├── README.md
├── README.pt.md
├── .gitignore
├── database/
│   └── schema.sql             # script de criação das tabelas (Supabase)
├── backend/                   # API (Node + Express)
│   ├── .env                   # segredos (NÃO vai para o GitHub)
│   ├── .env.example           # modelo do .env (vai para o GitHub)
│   ├── package.json
│   └── src/
│       ├── server.js          # arranque do servidor e ligação das rotas
│       ├── app.js
│       ├── db.js              # ligação à base de dados
│       ├── config/
│       │   └── cloudinary.js  # configuração do Cloudinary
│       ├── middleware/
│       │   └── auth.js        # validação do token JWT
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── users.routes.js
│       │   ├── materials.routes.js
│       │   ├── requests.routes.js
│       │   └── favorites.routes.js
│       └── sockets/
│           └── chat.js        # chat em tempo real
└── frontend/                  # interface (React + Vite)
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js         # proxy para a API
    └── src/
        ├── main.jsx
        ├── App.jsx            # rotas das páginas
        ├── index.css          # diretivas do Tailwind
        ├── lib/
        │   ├── api.js         # função para chamar a API (com token)
        │   └── socket.js      # ligação ao Socket.IO
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── MaterialCard.jsx
        │   └── FavButton.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Home.jsx
            ├── AddTopic.jsx
            ├── MaterialDetail.jsx
            ├── Profile.jsx
            ├── Requests.jsx
            └── Chat.jsx
```

---

## 4. Primeira vez: configurar o projeto na tua máquina

Usa o terminal do VS Code (PowerShell no Windows).

### 4.1 Clonar o repositório
```powershell
git clone https://github.com/MariaJoseConceicao/UNIPVCShare.git
cd UNIPVCShare
```

### 4.2 Instalar as dependências (uma vez por pasta)
```powershell
cd backend
npm install
cd ../frontend
npm install
cd ..
```

### 4.3 Criar o teu `backend/.env`
Copia o modelo:
```powershell
cd backend
copy .env.example .env
```
Depois abre o `backend/.env` e preenche os valores (ver secção 5). **O `.env` nunca se envia para o GitHub.**

Os valores partilhados (`DATABASE_URL`, `JWT_SECRET` e as credenciais do Cloudinary) são enviados em privado a cada membro pela responsável do projeto. Nunca os publiques no repositório, em issues, em pull requests nem em chats públicos.

---

## 5. Variáveis de ambiente (`backend/.env`)

```
PORT=3000
DATABASE_URL=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

| Variável | O que pôr |
|---|---|
| `PORT` | `3000` |
| `DATABASE_URL` | URL de ligação do Supabase (Session pooler), recebido em privado |
| `JWT_SECRET` | recebido em privado; tem de ser **igual para todos**, senão um login criado numa máquina não é válido noutra |
| `CLIENT_URL` | `http://localhost:5173` em desenvolvimento |
| `CLOUDINARY_*` | credenciais do Cloudinary, recebidas em privado (só quando se começar o upload de imagens) |

Regras de escrita: **sem aspas, sem espaços à volta do `=`** e sem texto depois do URL. O `DATABASE_URL` tem de terminar em `/postgres`.

Depois de alterares o `.env`, pára o servidor (`Ctrl+C`) e volta a arrancá-lo, porque ele só lê o ficheiro ao arrancar.

---

## 6. Base de dados (Supabase)

A base de dados já está criada no Supabase e as tabelas já existem. **Não corras outra vez o `database/schema.sql`** nem crieis uma base de dados própria: todos ligam-se à mesma base de dados partilhada através do `DATABASE_URL`.

O ficheiro `database/schema.sql` fica no repositório como documentação da estrutura (e para recriar a base de dados, se alguma vez for preciso).

| Tabela | Conteúdo |
|---|---|
| `users` | utilizadores (nome, email, password encriptada, escola) |
| `materials` | materiais partilhados (título, descrição, categoria, tipo, localidade, imagem, estado) |
| `requests` | pedidos de empréstimo/troca/oferta (material, quem pede, dono, estado) |
| `messages` | mensagens do chat, ligadas a um pedido |
| `favorites` | favoritos de cada utilizador |

Valores permitidos:
- **categoria:** `book`, `notes`, `calculator`, `other`
- **tipo:** `give` (oferecer), `lend` (emprestar), `swap` (trocar)
- **localidade:** Viana do Castelo, Ponte de Lima, Melgaço, Arcos de Valdevez
- **estado do material:** `available`, `reserved`, `closed`
- **estado do pedido:** `pending`, `accepted`, `declined`, `completed`, `cancelled`

Regras do grupo:
- Os **ids são UUID** (texto) e os campos chamam-se `id`.
- Como todos usam a mesma base de dados, os dados de teste são partilhados. Não apagues nem alteres dados de outras pessoas sem avisar o grupo.
- Se for preciso mudar a estrutura da base de dados, **edita o `database/schema.sql` e avisa o grupo**. Não alteres tabelas à mão no Supabase sem avisar.

---

## 7. Como correr o projeto

São precisos **dois terminais abertos ao mesmo tempo**.

**Terminal 1: backend**
```powershell
cd backend
npm run dev
```
Deve aparecer `API on http://localhost:3000`. Para testar a ligação à base de dados, abre:

`http://localhost:3000/api/health` → deve mostrar `{"ok":true,"dbTime":"..."}`

**Terminal 2: frontend**
```powershell
cd frontend
npm run dev
```
Abre o endereço mostrado (normalmente `http://localhost:5173`).

O frontend fala com a API através de um proxy (`vite.config.js`): no código do frontend chama-se `/api/...` e o Vite reencaminha para `http://localhost:3000`. Para parar um servidor: `Ctrl+C`.

---

## 8. Divisão do trabalho

Cada membro trabalha **no seu branch** e só mexe nos **seus ficheiros**.

| Membro | Branch | Responsável por |
|---|---|---|
| **A: Utilizadores** | `feature/auth-profile` | autenticação, perfil e histórico |
| **B: Materiais** | `feature/materials` | publicar, listar, pesquisar materiais e imagens |
| **C: Pedidos e chat** | `feature/chat-requests` | pedidos, chat e favoritos |

### Passo 0: esqueleto comum (uma pessoa, antes de dividir)
Para evitar conflitos no merge, quem monta a base deixa na `main` as rotas e as páginas **ligadas e vazias**:
- **Backend:** cada ficheiro de `routes/` com um router vazio e todos ligados no `server.js`:
  ```js
  // routes/auth.routes.js (igual nos outros)
  import { Router } from 'express';
  const router = Router();
  export default router;
  ```
  ```js
  // server.js
  import authRoutes from './routes/auth.routes.js';
  import usersRoutes from './routes/users.routes.js';
  import materialsRoutes from './routes/materials.routes.js';
  import requestsRoutes from './routes/requests.routes.js';
  import favoritesRoutes from './routes/favorites.routes.js';
  // ...
  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/materials', materialsRoutes);
  app.use('/api/requests', requestsRoutes);
  app.use('/api/favorites', favoritesRoutes);
  ```
- **Frontend:** cada página com um componente simples (`export default function Home() { return <h1>Home</h1>; }`) e todas as rotas no `App.jsx`.

Assim, cada pessoa só edita os seus ficheiros e o `server.js` e o `App.jsx` não voltam a mudar.

### Membro A: Utilizadores (`feature/auth-profile`)
Ficheiros: `routes/auth.routes.js`, `routes/users.routes.js`, `middleware/auth.js`, `context/AuthContext.jsx`, `components/Navbar.jsx`, `components/ProtectedRoute.jsx`, `pages/Login.jsx`, `pages/Register.jsx`, `pages/Profile.jsx`
- [ ] Registo (`POST /api/auth/register`) com password encriptada
- [ ] Login (`POST /api/auth/login`) que devolve o token JWT
- [ ] Middleware `auth.js` que valida o token nas rotas protegidas
- [ ] Ver e editar o perfil (`GET/PUT /api/users/me`)
- [ ] Histórico: materiais partilhados e pedidos feitos e recebidos (`GET /api/users/me/history`)
- [ ] Frontend: `AuthContext` (guarda o token e o utilizador), `ProtectedRoute`, `Navbar`, páginas Login, Register e Profile

### Membro B: Materiais (`feature/materials`)
Ficheiros: `routes/materials.routes.js`, `config/cloudinary.js`, `components/MaterialCard.jsx`, `pages/Home.jsx`, `pages/AddTopic.jsx`, `pages/MaterialDetail.jsx`
- [ ] Criar material (`POST /api/materials`) com upload de imagem para o Cloudinary
- [ ] Listar com pesquisa e filtros por texto, localidade, categoria e tipo (`GET /api/materials`)
- [ ] Ver um material (`GET /api/materials/:id`)
- [ ] Editar e apagar só os próprios materiais
- [ ] Frontend: Home com cartões e filtros, formulário Add Topic, página de produto

### Membro C: Pedidos, chat e favoritos (`feature/chat-requests`)
Ficheiros: `routes/requests.routes.js`, `routes/favorites.routes.js`, `sockets/chat.js`, `components/FavButton.jsx`, `pages/Requests.jsx`, `pages/Chat.jsx`, `lib/socket.js`
- [ ] Criar pedido sobre um material e listar pedidos feitos e recebidos
- [ ] Mudar o estado do pedido (aceitar, recusar, concluir, cancelar) e atualizar o estado do material
- [ ] Chat com Socket.IO: autenticar com o token, uma sala por pedido, guardar as mensagens
- [ ] Favoritos: adicionar, remover e listar
- [ ] Frontend: páginas Requests e Chat, botão de favorito

### Todos, no fim
- [ ] Juntar tudo na `main` por pull requests (ordem A → B → C)
- [ ] Testar o fluxo completo: registo → publicar material → pedir → aceitar → conversar
- [ ] Deploy
- [ ] Preparar a apresentação final

**Dependências:** o C precisa dos utilizadores (A) e dos materiais (B). Enquanto esperam, podem inserir dados de teste à mão no Supabase (**Table Editor**), tendo em conta que a base de dados é partilhada.

---

## 9. Plano da API

Os ids são UUID. As rotas marcadas com ✔ exigem o token no cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Token | Descrição | Membro |
|---|---|---|---|---|
| POST | `/api/auth/register` | – | criar conta; devolve `{ token, user }` | A |
| POST | `/api/auth/login` | – | entrar; devolve `{ token, user }` | A |
| GET / PUT | `/api/users/me` | ✔ | ver / editar perfil | A |
| GET | `/api/users/me/history` | ✔ | os meus materiais e pedidos | A |
| GET | `/api/materials` | – | listar (filtros: `search`, `location`, `category`, `mode`) | B |
| GET | `/api/materials/:id` | – | ver um material | B |
| POST | `/api/materials` | ✔ | criar (multipart/form-data, ficheiro opcional `image`) | B |
| PUT / DELETE | `/api/materials/:id` | ✔ | editar / apagar (só o dono) | B |
| POST | `/api/requests` | ✔ | pedir um material (`materialId`, `note`) | C |
| GET | `/api/requests?role=sent\|received` | ✔ | listar pedidos | C |
| PATCH | `/api/requests/:id` | ✔ | mudar estado (`status`) | C |
| GET | `/api/requests/:id/messages` | ✔ | histórico do chat | C |
| GET | `/api/favorites` | ✔ | listar favoritos | C |
| POST / DELETE | `/api/favorites/:materialId` | ✔ | adicionar / remover favorito | C |

**Chat (Socket.IO):** o cliente liga-se com `{ auth: { token } }`, envia `join` com o id do pedido e depois `message` com `{ requestId, text }`. Todos os participantes recebem o evento `message`.

**Formato das respostas de erro:** `{ "error": "mensagem" }` com o código HTTP adequado (400, 401, 403, 404, 409).

---

## 10. Como trabalhar com Git

### Regras de ouro
1. **Nunca** enviar o `.env` nem a pasta `node_modules` para o GitHub (estão no `.gitignore`).
2. **Nunca** trabalhar diretamente na `main`. Cada um trabalha no seu branch.
3. Ficheiros partilhados (`server.js`, `app.js`, `db.js`, `database/schema.sql`, `App.jsx`, `main.jsx`, `index.css`, `vite.config.js`, `lib/api.js`): **avisar o grupo antes de editar**.
4. Fazer commits pequenos e frequentes, com mensagens claras (ex.: `Add login endpoint`).

### Começar a trabalhar no teu branch (primeira vez)
```powershell
git checkout main
git pull
git checkout -b feature/nome-do-teu-branch
```

### Rotina diária
```powershell
git checkout feature/nome-do-teu-branch
git pull origin main              # traz as novidades da main para o teu branch
# ... trabalhar ...
git add .
git commit -m "Descrição curta do que fizeste"
git push -u origin feature/nome-do-teu-branch
```

Antes de fazer commit, corre `git status` e confirma que não aparece nenhum `.env` nem `node_modules` na lista.

### Juntar o teu trabalho à `main` (pull request)
1. No GitHub, abre o repositório e carrega em **Compare & pull request** (aparece depois do `push`).
2. Escreve uma descrição curta do que fizeste e escolhe um colega como revisor.
3. O colega revê o código e aprova.
4. Carrega em **Merge pull request**.
5. Os outros dois fazem `git pull origin main` nos seus branches para receberem as alterações.

Ordem de merge sugerida: **A → B → C**.

### Conflitos de merge
Acontecem quando duas pessoas mudam as mesmas linhas. O VS Code mostra as duas versões, e escolhes **Accept Current**, **Accept Incoming** ou **Accept Both**. Depois guardas, fazes `git add .` e `git commit`. Para os evitar, cada um mexe só nos seus ficheiros.

---

## 11. Problemas comuns

| Mensagem / sintoma | Causa provável | O que fazer |
|---|---|---|
| `Cannot GET /` | a raiz do backend não tem rota | usa `http://localhost:3000/api/health` |
| `ECONNREFUSED` ao ligar à BD | o `DATABASE_URL` não foi lido | confirma que o `.env` está em `backend/`, guardado, e reinicia o servidor |
| `password authentication failed` | password errada no `DATABASE_URL` | a password da base de dados pode ter mudado: pede o `DATABASE_URL` atualizado à responsável do projeto |
| `database "postgres - shared pooler" does not exist` | texto a mais no fim do URL | o URL tem de terminar em `/postgres` |
| `Tenant or user not found` | utilizador/host errado no URL | pede de novo o `DATABASE_URL` à responsável do projeto |
| Mudei o `.env` e nada mudou | o servidor só lê o `.env` ao arrancar | `Ctrl+C` e `npm run dev` outra vez |
| `Cannot use import statement outside a module` | falta `"type": "module"` | confirma-o no `backend/package.json` |
| `Unknown at rule @tailwind` no VS Code | o verificador de CSS não conhece o Tailwind | ignorar, ou instalar a extensão *Tailwind CSS IntelliSense* |
| `address already in use` / porta ocupada | já há um servidor a correr | fecha o outro terminal ou usa `Ctrl+C` |
| O `.env` aparece no `git status` | `.gitignore` incorreto | **não faças commit**; confirma que o `.gitignore` está na raiz do repositório e tem `.env` |

---

## 12. Deploy (mais tarde)

- **Backend:** Render (Web Service, pasta `backend`, comando de arranque `npm start`, variáveis de ambiente iguais às do `.env`). Usar o URL do **Session pooler** do Supabase.
- **Frontend:** Render (Static Site) ou Vercel. Em produção é preciso configurar o endereço da API e ajustar o `CLIENT_URL` do backend para o endereço do frontend.

---

## 13. Equipa

| Nome | Parte |
|---|---|
| _(nome)_ | A: Utilizadores |
| _(nome)_ | B: Materiais |
| _(nome)_ | C: Pedidos e chat |
