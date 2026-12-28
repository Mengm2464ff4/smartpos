import { useAuth, isManager } from '../store/authStore';
import { Heading } from '../components/ui';
export default function Profile() {
  const user = useAuth(s => s.user);
  const adminUrl = new URL('/admin/', import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1/').href;
  return <>
    <Heading title="My account" subtitle="Your current authenticated user and permissions." />
    <section className="panel max-w-xl stack">
      {[
        ['Username', user.username],
        ['Name', [user.first_name, user.last_name].filter(Boolean).join(' ') || '—'],
        ['Email', user.email || '—'],
        ['Phone', user.phone || '—'],
        ['Role', user.is_superuser ? 'ADMIN (superuser)' : user.role]
      ].map(([k, v]) => <div className="total-line" key={k}>
        <span className="muted">{k}</span>
        <strong>{v}</strong>
      </div>)}
      <div className="notice">User creation, password changes and role assignment are handled in Django Admin. The existing API only exposes your own account.</div>
      {isManager(user) && <a
        className="btn btn-secondary"
        href={adminUrl}
        target="_blank"
        rel="noreferrer"
      >Open Django Admin ↗</a>}
    </section>
  </>;
}
