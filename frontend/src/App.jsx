import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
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
            <Route path="/" element={<HomePlaceholder />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/requests" element={<Requests />} />
            </Route>
            
<Route path="/requests" element={<Requests />} /><Route path="/chat/:requestId" element={<Chat />} />
            {/* Keep this last: any address without a route shows the 404 page. */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
