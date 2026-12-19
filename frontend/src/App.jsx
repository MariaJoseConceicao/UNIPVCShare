import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GuestRoute from './components/GuestRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import UserProfile from './pages/UserProfile.jsx';
import Home from './pages/Home.jsx';
import AddTopic from './pages/AddTopic.jsx';
import MaterialDetail from './pages/MaterialDetail.jsx';

// TODO (member C): add the Requests and Chat pages once they export a component.

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/materials/:id" element={<MaterialDetail />} />
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/users/:id" element={<UserProfile />} />
              {/* Same form for both; the keys make React start it fresh when switching. */}
              <Route path="/add" element={<AddTopic key="add" />} />
              <Route path="/materials/:id/edit" element={<AddTopic key="edit" />} />
            </Route>
            {/* Keep this last: any address without a route shows the 404 page. */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
