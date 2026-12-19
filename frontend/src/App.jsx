import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GuestRoute from './components/GuestRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import Chat from './pages/Chat';
import Requests from './pages/Requests';
// TODO (members B and C): replace this placeholder and add the other pages
// (Home, AddTopic, MaterialDetail, Requests, Chat) once they export a component.
function HomePlaceholder() {
  return <h1 className="p-8 text-center text-2xl font-bold text-gray-800">Home</h1>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            {/* --- Rotas públicas (qualquer pessoa pode ver) --- */}
            <Route path="/" element={<Home />} />
            <Route path="/materials/:id" element={<MaterialDetail />} />

            {/* --- Rotas só para quem NÃO tem login --- */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* --- Rotas só para quem TEM login --- */}
            <Route element={<ProtectedRoute />}>
              {/* Código do colega: perfis e formulário de material */}
              <Route path="/profile" element={<Profile />} />
              <Route path="/users/:id" element={<UserProfile />} />
              {/* Mesmo formulário para criar e editar; as keys fazem o React recomeçar do zero ao trocar */}
              <Route path="/add" element={<AddTopic key="add" />} />
              <Route path="/materials/:id/edit" element={<AddTopic key="edit" />} />

              {/* A tua parte: pedidos e chat (um chat por pedido) */}
              <Route path="/requests" element={<Requests />} />
              <Route path="/chat/:requestId" element={<Chat />} />
            </Route>

            {/* Manter sempre no fim: qualquer endereço desconhecido mostra o 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
