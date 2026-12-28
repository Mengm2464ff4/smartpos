import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/authStore';

export default function ProtectedRoute() {
  const user = useAuth((state) => state.user);
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
