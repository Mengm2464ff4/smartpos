import { Navigate } from 'react-router-dom';
import { useAuth, isManager } from '../store/authStore';

export default function LandingRoute() {
  const user = useAuth((state) => state.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={isManager(user) ? '/dashboard' : '/pos'} replace />;
}
