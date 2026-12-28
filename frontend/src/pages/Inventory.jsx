import { useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { all } from '../services/api';
import {
  Heading,
  Button,
  Field,
  Modal,
  ErrorMessage,
  ListBody,
  useList,
  Pill
} from '../components/ui';
import { dateTime } from '../utils/format';
export default function Inventory() {
  const [tab, setTab] = useState('movements'),
    [kind, setKind] = useState(''),
    [products, setProducts] = useState([]),
    [lookupError, setLookupError] = useState(null),
    [open, setOpen] = useState(false),
    [form, setForm] = useState({ product: '', quantity: 1, kind: 'IN', note: '' }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null);
  const movements = useList('inventory/', kind ? { kind } : {}),
    low = useList('inventory/low-stock/'),
    stock = useList('products/', { is_active: true });
  const active = tab === 'movements' ? movements : tab === 'low' ? low : stock;
  useEffect(() => {
    all('products/', { is_active: true }).then(setProducts).catch(setLookupError);
  }, []);
  const names = Object.fromEntries(products.map(p => [p.id, p.name]));
  function change(k, v) {
    setForm(f => ({ ...f, [k]: v }));
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('inventory/adjust/', {
        ...form,
        product: Number(form.product),
        quantity: Number(form.quantity)
      });
      toast.success('Stock adjusted');
      setOpen(false);
      movements.reload();
      low.reload();
      stock.reload();
    }
    catch (e) {
      setError(e);
    }
    finally {
      setBusy(false);
    }
  }
  return <>
    <Heading title="Inventory" subtitle="Track stock levels and every inventory movement.">
      <Button variant="secondary" onClick={() => active.reload()}>
        <RefreshCw size={16} /> Refresh</Button>
      <Button onClick={() => {
        setError(null);
        setOpen(true);
      }}>
        <Plus size={16} /> Adjust stock</Button>
    </Heading>
    <section className="panel">
      <ErrorMessage error={lookupError} />
      <div className="toolbar">
        {[
          ['movements', 'Stock movements'],
          ['stock', 'Current stock'],
          ['low', 'Low stock']
        ].map(([k, v]) => <Button
          key={k}
          variant={tab === k ? 'primary' : 'secondary'}
          onClick={() => setTab(k)}
        >{v}</Button>)}
        {tab === 'movements' && <select
          className="control"
          value={kind}
          onChange={e => {
            setKind(e.target.value);
            movements.setPage(1);
          }}
        >
          <option value="">All movement types</option>
          {['IN', 'OUT', 'PURCHASE', 'SALE', 'REFUND'].map(v => <option key={v}>{v}</option>)}
        </select>}
      </div>
      <ListBody
        list={active}
        columns={tab === 'movements' ? [
          { key: 'id', label: 'ID' },
          {
            key: 'product',
            label: 'Product',
            render: r => names[r.product] || `#${r.product}`
          },
          {
            key: 'kind',
            label: 'Type',
            render: r => <Pill tone={['IN', 'PURCHASE', 'REFUND'].includes(r.kind) ? 'good' : 'warn'}>{r.kind}</Pill>
          },
          { key: 'quantity', label: 'Quantity' },
          { key: 'balance_after', label: 'Balance' },
          { key: 'reference', label: 'Reference' },
          { key: 'note', label: 'Note' },
          {
            key: 'created_at',
            label: 'Date',
            render: r => dateTime(r.created_at)
          }
        ] : [
          { key: 'name', label: 'Product' },
          { key: 'sku', label: 'SKU' },
          { key: 'stock_quantity', label: 'Available' },
          { key: 'low_stock_threshold', label: 'Threshold' }
        ]}
      />
    </section>
    {open && <Modal title="Manual stock adjustment" onClose={() => !busy && setOpen(false)}>
      <form onSubmit={submit}>
        <ErrorMessage error={error} />
        <div className="form-grid">
          <Field label="Product">
            <select
              required
              value={form.product}
              onChange={e => change('product', e.target.value)}
            >
              <option value="">Select product</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Direction">
            <select value={form.kind} onChange={e => change('kind', e.target.value)}>
              <option value="IN">Stock in</option>
              <option value="OUT">Stock out</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input
              required
              type="number"
              min="1"
              max="1000000"
              value={form.quantity}
              onChange={e => change('quantity', e.target.value)}
            />
          </Field>
          <Field label="Reason / note">
            <input
              maxLength="250"
              value={form.note}
              onChange={e => change('note', e.target.value)}
            />
          </Field>
        </div>
        <div className="form-actions">
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Apply adjustment'}</Button>
        </div>
      </form>
    </Modal>}
  </>;
}
