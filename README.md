# UNIPVCShare

🇬🇧 English | [🇵🇹 Português](README.pt.md)

Web application for IPVC students to **share, lend, swap or give away academic materials** (textbooks, notes, calculators, etc.), with a chat to arrange the exchanges.

Project for the Systems Integration course (UNIPVC / ESTG).

---

## 1. Technologies

| Part | Technology |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind CSS v3 |
| Backend | Node.js + Express |
| Database | Supabase (PostgreSQL), accessed with the `pg` library |
| Authentication | JWT (`jsonwebtoken`) + hashed passwords (`bcryptjs`) |
| Real-time chat | Socket.IO |
| Images | Cloudinary (upload with `multer`) |

---

## 2. What to install (every team member)

| Tool | Purpose | Check |
|---|---|---|
| Node.js (LTS version) | run backend and frontend (includes `npm`) | `node -v` and `npm -v` |
| Git | version control | `git --version` |
| VS Code | editor (recommended) | – |
| Postman (optional) | test the API without the frontend | – |

You do not need to install PostgreSQL: the database is hosted on Supabase.

Accounts:
- **GitHub:** shared repository (all 3 members as collaborators).
- **Supabase:** the project database is already created and set up. Members do **not** need a Supabase account.
- **Cloudinary:** image storage. To set up.
---

## 3. Repository structure

```
UNIPVCShare/
├── README.md
├── README.pt.md
├── .gitignore
├── database/
│   └── schema.sql             # table creation script (Supabase)
├── backend/                   # API (Node + Express)
│   ├── .env                   # secrets (NOT sent to GitHub)
│   ├── .env.example           # template of the .env (sent to GitHub)
│   ├── package.json
│   └── src/
│       ├── server.js          # server start-up and route wiring
│       ├── app.js
│       ├── db.js              # database connection
│       ├── config/
│       │   └── cloudinary.js  # Cloudinary configuration
│       ├── middleware/
│       │   └── auth.js        # JWT token validation
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── users.routes.js
│       │   ├── materials.routes.js
│       │   ├── requests.routes.js
│       │   └── favorites.routes.js
│       └── sockets/
│           └── chat.js        # real-time chat
└── frontend/                  # interface (React + Vite)
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js         # proxy to the API
    └── src/
        ├── main.jsx
        ├── App.jsx            # page routes
        ├── index.css          # Tailwind directives
        ├── lib/
        │   ├── api.js         # helper to call the API (with token)
        │   └── socket.js      # Socket.IO connection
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

## 4. First time: set up the project on your machine

Use the VS Code terminal (PowerShell on Windows).

### 4.1 Clone the repository
```powershell
git clone https://github.com/MariaJoseConceicao/UNIPVCShare.git
cd UNIPVCShare
```

### 4.2 Install the dependencies (once per folder)
```powershell
cd backend
npm install
cd ../frontend
npm install
cd ..
```

### 4.3 Create your `backend/.env`
Copy the template:
```powershell
cd backend
copy .env.example .env
```
Then open `backend/.env` and fill in the values (see section 5). **The `.env` is never sent to GitHub.**

The shared values (`DATABASE_URL`, `JWT_SECRET` and the Cloudinary credentials) are sent privately to each team member by the project owner. Never post them in the repository, in issues, in pull requests or in public chats.

---

## 5. Environment variables (`backend/.env`)

```
PORT=3000
DATABASE_URL=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
MAIL_SCRIPT_URL=
MAIL_SCRIPT_SECRET=
```

| Variable | What to put |
|---|---|
| `PORT` | `3000` |
| `DATABASE_URL` | Supabase connection string (Session pooler), received privately |
| `JWT_SECRET` | received privately; it must be **the same for everyone**, otherwise a login created on one machine is not valid on another |
| `CLIENT_URL` | `http://localhost:5173` in development |
| `CLOUDINARY_*` | Cloudinary credentials, received privately (only needed once image upload starts) |
| `MAIL_SCRIPT_URL`, `MAIL_SCRIPT_SECRET` | Google Apps Script web app that sends the registration code by email. Leave them empty in development: the code is then printed in the backend terminal |

Writing rules: **no quotes, no spaces around the `=`** and no text after the URL. The `DATABASE_URL` must end with `/postgres`.

After changing the `.env`, stop the server (`Ctrl+C`) and start it again, because it only reads the file on start-up.

---

## 6. Database (Supabase)

The database is already created on Supabase and the tables already exist. **Do not run `database/schema.sql` again** and do not create your own database: everyone connects to the same shared one through the `DATABASE_URL`.

The `database/schema.sql` file stays in the repository as documentation of the structure (and to recreate the database if ever needed).

| Table | Content |
|---|---|
| `users` | users (name, email, hashed password, school) |
| `materials` | shared materials (title, description, category, mode, location, image, status) |
| `requests` | lend/swap/give requests (material, requester, owner, status) |
| `messages` | chat messages, linked to a request |
| `favorites` | each user's favourites |
| `pending_registrations` | sign-ups waiting for the email code (moved to `users` once the code is confirmed) |

Allowed values:
- **category:** `book`, `notes`, `calculator`, `other`
- **mode:** `give`, `lend`, `swap`
- **location:** Viana do Castelo, Ponte de Lima, Melgaço, Arcos de Valdevez
- **material status:** `available`, `reserved`, `closed`
- **request status:** `pending`, `accepted`, `declined`, `completed`, `cancelled`

Team rules:
- **ids are UUIDs** (text) and the fields are called `id`.
- Since everyone uses the same database, test data is shared. Do not delete or edit other people's data without warning the group.
- If the database structure has to change, **edit `database/schema.sql` and tell the group**. Do not change tables by hand in Supabase without warning.

---

## 7. How to run the project

You need **two terminals open at the same time**.

**Terminal 1: backend**
```powershell
cd backend
npm run dev
```
You should see `API on http://localhost:3000`. To test the database connection, open:

`http://localhost:3000/api/health` → should show `{"ok":true,"dbTime":"..."}`

**Terminal 2: frontend**
```powershell
cd frontend
npm run dev
```
Open the address shown (usually `http://localhost:5173`).

The frontend talks to the API through a proxy (`vite.config.js`): the frontend code calls `/api/...` and Vite forwards it to `http://localhost:3000`. To stop a server: `Ctrl+C`.

---

## 8. Work split

Each member works **on their own branch** and only touches **their own files**.

| Member | Branch | Responsible for |
|---|---|---|
| **A: Users** | `feature/auth-profile` | authentication, profile and history |
| **B: Materials** | `feature/materials` | publish, list, search materials and images |
| **C: Requests and chat** | `feature/chat-requests` | requests, chat and favourites |

### Step 0: common skeleton (one person, before splitting)
To avoid merge conflicts, whoever sets up the base leaves the routes and pages **wired up and empty** on `main`:
- **Backend:** every file in `routes/` with an empty router, all wired in `server.js`:
  ```js
  // routes/auth.routes.js (same in the others)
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
- **Frontend:** every page with a simple component (`export default function Home() { return <h1>Home</h1>; }`) and all routes in `App.jsx`.

This way each person only edits their own files, and `server.js` and `App.jsx` do not change again.

### Member A: Users (`feature/auth-profile`)
Files: `routes/auth.routes.js`, `routes/users.routes.js`, `middleware/auth.js`, `context/AuthContext.jsx`, `components/Navbar.jsx`, `components/ProtectedRoute.jsx`, `pages/Login.jsx`, `pages/Register.jsx`, `pages/Profile.jsx`
- [x] Register (`POST /api/auth/register`) with hashed password
- [x] Login (`POST /api/auth/login`) returning the JWT token
- [x] `auth.js` middleware that validates the token on protected routes
- [x] View and edit profile (`GET/PUT /api/users/me`)
- [x] History: shared materials and requests made and received (`GET /api/users/me/history`)
- [x] Frontend: `AuthContext` (stores token and user), `ProtectedRoute`, `Navbar`, Login, Register and Profile pages

### Member B: Materials (`feature/materials`)
Files: `routes/materials.routes.js`, `config/cloudinary.js`, `components/MaterialCard.jsx`, `pages/Home.jsx`, `pages/AddTopic.jsx`, `pages/MaterialDetail.jsx`
- [ ] Create material (`POST /api/materials`) with image upload to Cloudinary
- [ ] List with search and filters by text, location, category and mode (`GET /api/materials`)
- [ ] View one material (`GET /api/materials/:id`)
- [ ] Edit and delete only your own materials
- [ ] Frontend: Home with cards and filters, Add Topic form, product page

### Member C: Requests, chat and favourites (`feature/chat-requests`)
Files: `routes/requests.routes.js`, `routes/favorites.routes.js`, `sockets/chat.js`, `components/FavButton.jsx`, `pages/Requests.jsx`, `pages/Chat.jsx`, `lib/socket.js`
- [ ] Create a request for a material and list requests sent and received
- [ ] Change the request status (accept, decline, complete, cancel) and update the material status
- [ ] Chat with Socket.IO: authenticate with the token, one room per request, save the messages
- [ ] Favourites: add, remove and list
- [ ] Frontend: Requests and Chat pages, favourite button

### Everyone, at the end
- [ ] Merge everything into `main` through pull requests (order A → B → C)
- [ ] Test the full flow: register → publish material → request → accept → chat
- [ ] Deploy
- [ ] Prepare the final presentation

**Dependencies:** C needs users (A) and materials (B). While waiting, you can insert test data by hand in Supabase (**Table Editor**), keeping in mind that the database is shared.

---

## 9. API plan

Ids are UUIDs. Routes marked with ✔ require the token in the `Authorization: Bearer <token>` header.

| Method | Route | Token | Description | Member |
|---|---|---|---|---|
| POST | `/api/auth/register` | – | start a registration: emails a 6-digit code | A |
| POST | `/api/auth/register/verify` | – | confirm the code and create the account; returns `{ token, user }` | A |
| POST | `/api/auth/login` | – | log in; returns `{ token, user }` | A |
| GET / PUT | `/api/users/me` | ✔ | view / edit profile | A |
| GET | `/api/users/me/history` | ✔ | my materials and requests | A |
| GET | `/api/materials` | – | list (filters: `search`, `location`, `category`, `mode`) | B |
| GET | `/api/materials/:id` | – | view one material | B |
| POST | `/api/materials` | ✔ | create (multipart/form-data, optional `image` file) | B |
| PUT / DELETE | `/api/materials/:id` | ✔ | edit / delete (owner only) | B |
| POST | `/api/requests` | ✔ | request a material (`materialId`, `note`) | C |
| GET | `/api/requests?role=sent\|received` | ✔ | list requests | C |
| PATCH | `/api/requests/:id` | ✔ | change status (`status`) | C |
| GET | `/api/requests/:id/messages` | ✔ | chat history | C |
| GET | `/api/favorites` | ✔ | list favourites | C |
| POST / DELETE | `/api/favorites/:materialId` | ✔ | add / remove favourite | C |

**Chat (Socket.IO):** the client connects with `{ auth: { token } }`, sends `join` with the request id and then `message` with `{ requestId, text }`. All participants receive the `message` event.

**Error response format:** `{ "error": "message" }` with the appropriate HTTP code (400, 401, 403, 404, 409).

---

## 10. How to work with Git

### Golden rules
1. **Never** send the `.env` or the `node_modules` folder to GitHub (they are in the `.gitignore`).
2. **Never** work directly on `main`. Each person works on their own branch.
3. Shared files (`server.js`, `app.js`, `db.js`, `database/schema.sql`, `App.jsx`, `main.jsx`, `index.css`, `vite.config.js`, `lib/api.js`): **tell the group before editing**.
4. Make small, frequent commits with clear messages (e.g. `Add login endpoint`).

### Start working on your branch (first time)
```powershell
git checkout main
git pull
git checkout -b feature/your-branch-name
```

### Daily routine
```powershell
git checkout feature/your-branch-name
git pull origin main              # brings the news from main into your branch
# ... work ...
git add .
git commit -m "Short description of what you did"
git push -u origin feature/your-branch-name
```

Before committing, run `git status` and check that no `.env` or `node_modules` appears in the list.

### Merge your work into `main` (pull request)
1. On GitHub, open the repository and click **Compare & pull request** (it shows up after the `push`).
2. Write a short description of what you did and pick a teammate as reviewer.
3. The teammate reviews the code and approves.
4. Click **Merge pull request**.
5. The other two run `git pull origin main` on their branches to receive the changes.

Suggested merge order: **A → B → C**.

### Merge conflicts
They happen when two people change the same lines. VS Code shows both versions and you choose **Accept Current**, **Accept Incoming** or **Accept Both**. Then you save, run `git add .` and `git commit`. To avoid them, each person only touches their own files.

---

## 11. Common problems

| Message / symptom | Likely cause | What to do |
|---|---|---|
| `Cannot GET /` | the backend root has no route | use `http://localhost:3000/api/health` |
| `ECONNREFUSED` when connecting to the DB | the `DATABASE_URL` was not read | check that the `.env` is in `backend/`, saved, and restart the server |
| `password authentication failed` | wrong password in the `DATABASE_URL` | the database password may have changed: ask the project owner for the updated `DATABASE_URL` |
| `database "postgres - shared pooler" does not exist` | extra text at the end of the URL | the URL must end with `/postgres` |
| `Tenant or user not found` | wrong user/host in the URL | ask the project owner for the `DATABASE_URL` again |
| I changed the `.env` and nothing changed | the server only reads the `.env` on start-up | `Ctrl+C` and `npm run dev` again |
| `Cannot use import statement outside a module` | missing `"type": "module"` | check it in `backend/package.json` |
| `Unknown at rule @tailwind` in VS Code | the CSS checker does not know Tailwind | ignore it, or install the *Tailwind CSS IntelliSense* extension |
| `address already in use` / port busy | a server is already running | close the other terminal or use `Ctrl+C` |
| The `.env` shows up in `git status` | wrong `.gitignore` | **do not commit**; check that the `.gitignore` is in the repository root and contains `.env` |

---

## 12. Deploy (later)

- **Backend:** Render (Web Service, `backend` folder, start command `npm start`, environment variables equal to the `.env`). Use the Supabase **Session pooler** URL.
- **Frontend:** Render (Static Site) or Vercel. In production you must configure the API address and set the backend's `CLIENT_URL` to the frontend address.

---

## 13. Team

| Name | Part |
|---|---|
| Radek Chuděj | A: Users |
| _(name)_ | B: Materials |
| _(name)_ | C: Requests and chat |
