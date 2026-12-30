import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authApi, clearAuth } from '../services/api.js';

export default function ProtectedRoute({ children, adminOnly = false, allowWhenMustChangePassword = false }) {
  const [state, setState] = useState({ loading: true, user: null });
  const location = useLocation();

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then(({ user }) => {
        if (active) setState({ loading: false, user });
      })
      .catch(() => {
        clearAuth();
        if (active) setState({ loading: false, user: null });
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (state.loading) {
    return (
      <div className="route-loading">
        <span className="loader" /> Checking your secure session…
      </div>
    );
  }

  if (!state.user) {
    return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />;
  }

  // Strict frontend lock: keep user on Home (or Admin root) with the blocking popup until permanent password is set
  if (state.user.mustChangePassword && !allowWhenMustChangePassword) {
    const targetHome = state.user.role === 'admin' ? '/admin' : '/home';
    return <Navigate to={targetHome} replace />;
  }

  if (adminOnly && state.user.role !== 'admin') {
    return <Navigate to="/home" replace />;
  }

  return children;
}
