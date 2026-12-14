import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

// The opposite of ProtectedRoute: pages only for logged-out users (Login, Register).
// A logged-in user is sent to the page they came from, or Home.
export default function GuestRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="p-8 text-center text-gray-500">Loading…</p>;
  }
  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  }
  return children ?? <Outlet />;
}
