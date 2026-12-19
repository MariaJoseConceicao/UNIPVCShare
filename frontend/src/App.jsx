
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';

import { FavoritesProvider } from './context/FavoritesProvider.jsx';

import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GuestRoute from './components/GuestRoute.jsx';

import FloatingChatButton from './components/FloatingChatButton.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import UserProfile from './pages/UserProfile.jsx';
import Home from './pages/Home.jsx';
import AddTopic from './pages/AddTopic.jsx';
import MaterialDetail from './pages/MaterialDetail.jsx';


import Chat from './pages/Chat.jsx';
import Requests from './pages/Requests.jsx';
import Favorites from './pages/Favorites.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* Favorites: loads the list once and shares it with the cards and material page */}
        <FavoritesProvider>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <Routes>
              {/* --- Public routes (accessible to anyone) --- */}
              <Route path="/" element={<Home />} />
              <Route path="/materials/:id" element={<MaterialDetail />} />

              {/* --- Routes only for users who are NOT logged in --- */}
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              {/* --- Routes only for users who ARE logged in --- */}
              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<Profile />} />
                <Route path="/users/:id" element={<UserProfile />} />
                <Route path="/add" element={<AddTopic key="add" />} />
                <Route path="/materials/:id/edit" element={<AddTopic key="edit" />} />
                <Route path="/requests" element={<Requests />} />
                <Route path="/chat/:requestId" element={<Chat />} />
                <Route path="/favorites" element={<Favorites />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>

            {/* Floating chat button: stays fixed in the screen corner and appears on every page (logged-in users only) */}
            <FloatingChatButton />
          </div>
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}