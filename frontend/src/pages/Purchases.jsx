import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { all } from '../services/api';
import {
  Heading,
  Button,
  Field,
  Modal,
  ErrorMessage,
  ListBody,
  useList
} from '../components/ui';
import { money, dateTime, cents } from '../utils/format';
const blank = () => ({ product: '', quantity: 1, unit_cost: '0.00' });
export default function Purchases() {
  const list = useList('purchases/'),
    [suppliers, setSuppliers] = useState([]),
    [products, setProducts] = useState([]),
    [lookupError, setLookupError] = useState(null),
    [open, setOpen] = useState(false),
    [supplier, setSupplier] = useState(''),
    [items, setItems] = useState([blank()]),
    [detail, setDetail] = useState(null),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([all('suppliers/'), all('products/', { is_active: true })]).then(([s, p]) => {
      setSuppliers(s);
      setProducts(p);
    }).catch(setLookupError);
  }, []);
  const productName = id => products.find(p => p.id === id)?.name || `#${id}`,
    supplierName = id => suppliers.find(s => s.id === id)?.name || `#${id}`;
  function update(i, k, v) {
    setItems(old => old.map((r, j) => j === i ? {
      ...r,
      [k]: v,
      ...(k === 'product' ? { unit_cost: products.find(p => p.id === Number(v))?.cost_price || '0.00' } : {})
    } : r));
  }
  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (new Set(items.map(i => i.product)).size !== items.length) {
      setError('Each product may appear only once.');
      return;
    }
    setBusy(true);
    try {
      await api.post('purchases/', {
        supplier: Number(supplier), items: items.map(i => ({
          ...i,
          product: Number(i.product),
          quantity: Number(i.quantity)
        }))
      });
      toast.success('Purchase received and stock updated');
      setOpen(false);
      list.reload();
    }
    catch (e) {
      setError(e);
      if (!e.response || e.response.status >= 500)
        toast.error('Check purchase history before retrying; the server may have saved it.');
    }
    finally {
      setBusy(false);
    }
  }
  return <>
    <Heading title="Purchases" subtitle="Receive stock from suppliers and review purchase history.">
      <Button onClick={() => {
        setOpen(true);
        setError(null);
        setItems([blank()]);
        setSupplier('');
      }}>
        <Plus size={17} /> Receive purchase</Button>
    </Heading>
    <section className="panel">
      <ErrorMessage error={lookupError} />
      <ListBody
        list={list}
        columns={[
          {
            key: 'id',
            label: 'Purchase',
            render: r => `PUR-${r.id}`
          },
          {
            key: 'supplier',
            label: 'Supplier',
            render: r => supplierName(r.supplier)
          },
          {
            key: 'items',
            label: 'Lines',
            render: r => r.items.length
          },
          {
            key: 'total',
            label: 'Total',
            render: r => money(r.total)
          },
          {
            key: 'created_at',
            label: 'Received',
            render: r => dateTime(r.created_at)
          },
          {
            key: 'detail',
            label: 'Details',
            render: r => <Button variant="secondary" onClick={() => setDetail(r)}>View</Button>
          }
        ]}
      />
    </section>
    {open && <Modal title="Receive purchase" onClose={() => !busy && setOpen(false)}>
      <form className="stack" onSubmit={submit}>
        <ErrorMessage error={error} />
        <Field label="Supplier">
          <select
            required
            value={supplier}
            onChange={e => setSupplier(e.target.value)}
          >
            <option value="">Select supplier</option>
            {suppliers.filter(s => s.is_active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        {items.map((r, i) => <div key={i} className="mini-row">
          <Field label="Product">
            <select
              required
              value={r.product}
              onChange={e => update(i, 'product', e.target.value)}
            >
              <option value="">Select</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Qty">
            <input
              type="number"
              min="1"
              max="10000"
              required
              value={r.quantity}
              onChange={e => update(i, 'quantity', e.target.value)}
            />
          </Field>
          <Field label="Unit cost">
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={r.unit_cost}
              onChange={e => update(i, 'unit_cost', e.target.value)}
            />
          </Field>
          <Button
            variant="danger"
            disabled={items.length === 1}
            onClick={() => setItems(v => v.filter((_, j) => j !== i))}
            aria-label="Remove item"
          >
            <Trash2 size={16} />
          </Button>
        </div>)}
        <Button
          variant="secondary"
          disabled={items.length >= 100}
          onClick={() => setItems(v => [...v, blank()])}
        >
          <Plus size={16} /> Add line</Button>
        <div className="total-line">
          <strong>Estimated total</strong>
          <h2>
            {money(items.reduce((s, i) => s + cents(i.unit_cost) * Number(i.quantity), 0) / 100)}
          </h2>
        </div>
        <Button type="submit" disabled={busy}>{busy ? 'Receiving…' : 'Confirm purchase'}</Button>
      </form>
    </Modal>}
    {detail && <Modal title={`Purchase #${detail.id}`} onClose={() => setDetail(null)}>
      <div className="stack">
        <p>{supplierName(detail.supplier)} · {dateTime(detail.created_at)}</p>
        {detail.items.map(i => <div className="total-line" key={i.id}>
          <span>{productName(i.product)} × {i.quantity}</span>
          <strong>{money(Number(i.unit_cost) * i.quantity)}</strong>
        </div>)}
        <div className="divider" />
        <div className="total-line">
          <strong>Total</strong>
          <h2>{money(detail.total)}</h2>
        </div>
      </div>
    </Modal>}
  </>;
}
