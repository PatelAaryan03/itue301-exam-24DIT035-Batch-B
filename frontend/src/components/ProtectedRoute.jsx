import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ role }) {
  const { token, role: userRole } = useAuth();

  if (!token || !userRole) {
    return <Navigate to="/" replace />;
  }
  if (role && userRole !== role) {
    return <Navigate to={userRole === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }
  return <Outlet />;
}
