import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, isTokenValid } from '../context/AuthContext.jsx';

/**
 * Guards a route.
 *  - No (or expired) token          -> redirect to "/"
 *  - roles given and role not in it -> redirect to "/my-appointments"
 *    (e.g. a patient opening /doctor)
 */
export default function ProtectedRoute({ children, roles }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token || !isTokenValid(token)) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(role)) {
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
}
