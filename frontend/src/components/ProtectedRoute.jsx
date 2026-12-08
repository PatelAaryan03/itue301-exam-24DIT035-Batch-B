import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ role }) {
  const { token, role: userRole } = useAuth();

  if (!token || !userRole) {
    return <Navigate to="/" replace />;
  }
  if (role && userRole !== role) {
    const fallbackRoutes = {
      customer: { agent: '/agent', admin: '/admin' },
      agent: { customer: '/my-parcels', admin: '/admin' },
      admin: { customer: '/my-parcels', agent: '/agent' }
    };
    return <Navigate to={fallbackRoutes[role]?.[userRole] || '/'} replace />;
  }
  return <Outlet />;
}
