import { useEffect, useState } from 'react';
import {
  Package,
  Search,
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { all } from '../services/api';
import { useCart } from '../store/cartStore';
import { isManager, useAuth } from '../store/authStore';
import {
  Heading,
  Button,
  Field,
  Modal,
  ErrorMessage,
  Loading,
  Empty,
  Pill
} from '../components/ui';
import Receipt from '../components/Receipt';
import { money, cents, decimal } from '../utils/format';
export default function POS() {
  const manager = isManager(useAuth(s => s.user)),
    userId = useAuth(s => s.user.id),
    cart = useCart(),
    [products, setProducts] = useState([]),
    [customers, setCustomers] = useState([]),
    [categories, setCategories] = useState([]),
    [search, setSearch] = useState(''),
    [category, setCategory] = useState(''),
    [customer, setCustomer] = useState(''),
    [discount, setDiscount] = useState('0.00'),
    [method, setMethod] = useState('CASH'),
    [received, setReceived] = useState(''),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null),
    [catalogError, setCatalogError] = useState(null),
    [receipt, setReceipt] = useState(null);
  const keyName = `smartpos.pending-checkout.${userId}`,
    [pending, setPending] = useState(() => {
      try {
        return JSON.parse(sessionStorage.getItem(keyName) || 'null');
      }
      catch {
        return null;
      }
    });
  async function load() {
    setLoading(true);
    setCatalogError(null);
    try {
      const [p, c, t] = await Promise.all([all('products/', { is_active: true }), all('customers/'), all('categories/')]);
      setProducts(p);
      setCustomers(c.filter(x => x.is_active));
      setCategories(t);
    }
    catch (e) {
      setCatalogError(e);
    }
    finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    return () => useCart.getState().clear();
  }, []);
  const subtotal = cart.items.reduce((s, i) => s + cents(i.selling_price) * i.quantity, 0),
    disc = manager ? cents(discount) : 0,
    total = subtotal - disc,
    paid = method === 'CASH' ? cents(received) : total,
    valid = cart.items.length > 0 && disc >= 0 && total >= 0 && paid >= total;
  const filtered = products.filter(p => (!category || String(p.category) === category) && [p.name, p.sku, p.barcode].some(x => String(x || '').toLowerCase().includes(search.toLowerCase())));
  function keep(payload) {
    setPending(payload);
    if (payload)
      sessionStorage.setItem(keyName, JSON.stringify(payload));
    else
      sessionStorage.removeItem(keyName);
  }
  async function send(payload) {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post('sales/checkout/', payload);
      keep(null);
      cart.clear();
      setDiscount('0.00');
      setReceived('');
      setCustomer('');
      setReceipt(data);
      toast.success('Sale completed');
      load();
    }
    catch (e) {
      setError(e);
      if (e.response && [400, 403, 404].includes(e.response.status))
        keep(null);
    }
    finally {
      setBusy(false);
    }
  }
  function checkout(e) {
    e.preventDefault();
    if (!valid || busy || pending)
      return;
    const payload = {
      checkout_key: crypto.randomUUID(),
      customer: customer ? Number(customer) : null,
      items: cart.items.map(i => ({ product: i.id, quantity: i.quantity })),
      discount: decimal(disc),
      method,
      received: decimal(paid)
    };
    keep(payload);
    send(payload);
  }
  return <>
    <Heading title="Point of sale" subtitle="Select products, collect payment and generate a receipt.">
      <Button variant="secondary" onClick={load}>
        <RefreshCw size={16} /> Refresh stock</Button>
    </Heading>
    {pending && <div className="panel mb-4 stack">
      <h2>Unconfirmed checkout</h2>
      <p className="muted">A checkout request may have reached Django. Retry the exact saved request with its original UUID to avoid duplicate sales. Do not start a new sale until resolved.</p>
      <Button disabled={busy} onClick={() => send(pending)}>{busy ? 'Checking…' : 'Retry saved checkout'}</Button>
    </div>}
    <ErrorMessage error={catalogError} />
    <div className="two-col">
      <section className="panel">
        <div className="toolbar">
          <Search size={18} />
          <input
            className="control"
            value={search}
            placeholder="Name, SKU or barcode…"
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="control"
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {loading ? <Loading /> : <div className="pos-grid">
          {filtered.map(p => <button
            className="product-card"
            key={p.id}
            disabled={p.stock_quantity <= 0 || !!pending || busy}
            onClick={() => cart.add(p)}
          >
            <div className="product-image">
              {p.image ? <img src={p.image} alt="" /> : <Package size={32} />}
            </div>
            <strong>{p.name}</strong>
            <span className="muted text-xs">{p.sku}</span>
            <strong className="text-brand">{money(p.selling_price)}</strong>
            <Pill tone={p.stock_quantity > 0 ? 'good' : 'bad'}>{p.stock_quantity} available</Pill>
          </button>)}
        </div>}
        {!loading && !filtered.length && <Empty text="No matching products" />}
      </section>
      <section className="panel">
        <div className="panel-title">
          <h2 className="actions">
            <ShoppingCart size={19} /> Current sale</h2>
          <Button
            variant="ghost"
            disabled={!!pending || busy}
            onClick={cart.clear}
          >
            <Trash2 size={16} /> Clear</Button>
        </div>
        <ErrorMessage error={error} />
        <form onSubmit={checkout} className="stack">
          <Field label="Customer">
            <select
              disabled={!!pending || busy}
              value={customer}
              onChange={e => setCustomer(e.target.value)}
            >
              <option value="">Walk-in customer</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          {!cart.items.length && <Empty text="Add products to begin" />}
          {cart.items.map(i => <div className="cart-row" key={i.id}>
            <div className="min-w-0">
              <strong>{i.name}</strong>
              <p className="muted text-xs">{money(i.selling_price)} each</p>
            </div>
            <div className="actions flex-nowrap">
              <Button
                variant="secondary"
                disabled={!!pending || busy}
                onClick={() => cart.quantity(i.id, i.quantity - 1)}
                aria-label="Decrease"
              >
                <Minus size={14} />
              </Button>
              <span>{i.quantity}</span>
              <Button
                variant="secondary"
                disabled={!!pending || busy || i.quantity >= i.stock_quantity || i.quantity >= 10000}
                onClick={() => cart.quantity(i.id, i.quantity + 1)}
                aria-label="Increase"
              >
                <Plus size={14} />
              </Button>
            </div>
            <strong>{money(cents(i.selling_price) * i.quantity / 100)}</strong>
          </div>)}
          <div className="total-line">
            <span>Subtotal</span>
            <strong>{money(subtotal / 100)}</strong>
          </div>
          {manager && <Field label="Discount">
            <input
              disabled={!!pending || busy}
              type="number"
              min="0"
              max={subtotal / 100}
              step="0.01"
              value={discount}
              onChange={e => setDiscount(e.target.value)}
            />
          </Field>}
          <div className="total-line">
            <strong>Total due</strong>
            <h1>{money(total / 100)}</h1>
          </div>
          <Field label="Payment method">
            <select
              disabled={!!pending || busy}
              value={method}
              onChange={e => setMethod(e.target.value)}
            >
              <option value="CASH">Cash</option>
              <option value="DEMO_QR">QR (simulation)</option>
              <option value="DEMO_CARD">Card (simulation)</option>
            </select>
          </Field>
          {method === 'CASH' ? <Field label="Cash received">
            <input
              disabled={!!pending || busy}
              type="number"
              min="0"
              step="0.01"
              required
              value={received}
              onChange={e => setReceived(e.target.value)}
            />
          </Field> : <p className="notice">Simulation only. No real payment is processed.</p>}
          <div className="total-line">
            <span>Change</span>
            <strong>{money(Math.max(0, paid - total) / 100)}</strong>
          </div>
          <Button
            className="w-full"
            type="submit"
            disabled={!valid || busy || !!pending}
          >{busy ? 'Processing…' : 'Complete sale'}</Button>
        </form>
      </section>
    </div>
    {receipt && <Modal title="Sale completed" onClose={() => setReceipt(null)}>
      <Receipt sale={receipt} />
    </Modal>}
  </>;
}
