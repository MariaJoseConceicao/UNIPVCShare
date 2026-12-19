import { Link, useLocation } from 'react-router-dom';

// Shown for any address that has no route (catch-all "*" in App.jsx).
export default function NotFound() {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto mt-16 max-w-md p-6 text-center">
      <p className="text-6xl font-bold text-gray-900">404</p>
      <h1 className="mt-4 text-2xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-2 break-words text-gray-600">
        The page <code className="rounded bg-gray-100 px-1">{pathname}</code> does not exist.
      </p>
      <Link
        to="/"
        className="btn btn-primary mt-6"
      >
        Back to Home
      </Link>
    </div>
  );
}
