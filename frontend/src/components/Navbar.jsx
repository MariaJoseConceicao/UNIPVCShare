import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

// Menu link style: the current page link is highlighted.
const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium ${
    isActive ? 'bg-emerald-700 text-white' : 'text-emerald-50 hover:bg-emerald-500'
  }`;

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  // Ends the session and sends the user to login.
  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="bg-emerald-600 shadow">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        {/* App name: links to Home */}
        <Link to="/" className="text-lg font-bold text-white">
          UNIPVCShare
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          {isAuthenticated ? (
            <>
              {/* Links for logged-in users */}
              <NavLink to="/add" className={linkClass}>
                Add material
              </NavLink>
              <NavLink to="/requests" className={linkClass}>
                Requests
              </NavLink>
              {/* Favourites: list of saved materials */}
              <NavLink to="/favorites" className={linkClass}>
                Favourites
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                {user?.name || 'Profile'}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-1 rounded-md bg-white px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              {/* Links for users who are not logged in */}
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}