import { Outlet } from 'react-router-dom';
import { Store, ShieldCheck, Boxes, Receipt } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="login">
      <div className="login-hero">
        <div className="brand" style={{ padding: 0 }}>
          <span className="brandmark">
            <Store size={23} />
          </span>SmartPOS</div>
        <div className="stack">
          <p className="eyebrow" style={{ color: '#69dbca' }}>RETAIL OPERATIONS / ONE WORKSPACE</p>
          <h1>Run your store with confidence.</h1>
          <p>Manage inventory, receive stock, ring up sales and understand your business in one connected system.</p>
          <div className="actions" style={{ gap: 22, marginTop: 12 }}>
            <Boxes size={25} />
            <Receipt size={25} />
            <ShieldCheck size={25} />
          </div>
        </div>
        <p className="hero-foot text-xs">SmartPOS · Point of sale & inventory management</p>
      </div>
      <div className="login-form">
        <Outlet />
      </div>
  
    </div>
  );
}
