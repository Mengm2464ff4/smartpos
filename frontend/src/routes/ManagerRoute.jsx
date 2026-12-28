import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, isManager } from '../store/authStore';

export default function ManagerRoute() {
  const user = useAuth((state) => state.user);
  if (!user) return <Navigate to="/login" replace />;
  return isManager(user) ? <Outlet /> : <Navigate to="/pos" replace />;
}
