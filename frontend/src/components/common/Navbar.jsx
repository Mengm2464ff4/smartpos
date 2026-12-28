import { useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '../../store/authStore';

export default function Navbar({ onToggleMenu }) {
  const user = useAuth((state) => state.user);
  const clear = useAuth((state) => state.clear);
  const navigate = useNavigate();
  const username = user?.username || 'User';
  const role = user?.is_superuser ? 'ADMIN' : user?.role;

  function handleLogout() {
    clear();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="actions">
        <button
          type="button"
          className="btn btn-ghost mobile-menu"
          aria-label="Open menu"
          onClick={onToggleMenu}
        >
          <Menu size={22} />
        </button>
        <span className="muted">
          <span className="status-dot" /> Retail management
        </span>
      </div>

      <div className="actions">
        <div className="avatar">{username.charAt(0).toUpperCase()}</div>
        <div className="hidden sm:block">
          <strong>{username}</strong>
          <div className="muted text-xs">{role}</div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          aria-label="Log out"
          onClick={handleLogout}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
