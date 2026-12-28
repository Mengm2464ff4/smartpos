import { useEffect, useState } from 'react';
import { Plus, Pencil, Search, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { all } from '../services/api';
import { useAuth, isManager } from '../store/authStore';
import {
  Heading,
  Button,
  Field,
  Modal,
  ErrorMessage,
  ListBody,
  Pill,
  useList
} from '../components/ui';
import { money } from '../utils/format';

export default function MasterData({ kind, config }) {
  const user = useAuth(state => state.user);
  const manager = isManager(user);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [cats, setCats] = useState([]);
  const [lookupError, setLookupError] = useState(null);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const list = useList(`${kind}/`, {
    ...(search ? { search } : {}),
    ...(kind === 'products' && category ? { category } : {}),
  });

  useEffect(() => {
    if (kind === 'products')
      all('categories/').then(setCats).catch(setLookupError);
  }, [kind]);
  function open(r) {
    setEdit(r || {});
    const existingValues = Object.fromEntries(
      config.fields
        .filter(([k]) => k !== 'image' && r && r[k] !== undefined)
        .map(([k]) => [k, r[k] ?? ''])
    );

    setForm({ ...config.defaults, ...existingValues });
    setError(null);
  }
  function change(k, v) {
    setForm(f => ({ ...f, [k]: v }));
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let payload = { ...form };
      if (kind === 'products') {
        payload.category = Number(payload.category);
        payload.low_stock_threshold = Number(payload.low_stock_threshold);
        payload.barcode = payload.barcode || null;
        if (payload.image instanceof File) {
          const fd = new FormData();
          Object.entries(payload).forEach(([k, v]) => {
            if (v !== null)
              fd.append(k, v);
            else if (k === 'barcode')
              fd.append(k, '');
          });
          payload = fd;
        }
        else
          delete payload.image;
      }
      if (edit.id)
        await api.patch(`${kind}/${edit.id}/`, payload);
      else
        await api.post(`${kind}/`, payload);
      toast.success(edit.id ? 'Changes saved' : 'Record created');
      setEdit(null);
      list.reload();
    }
    catch (e) {
      setError(e);
    }
    finally {
      setBusy(false);
    }
  }
  const active = {
    key: 'is_active',
    label: 'Status',
    render: r => <Pill tone={r.is_active ? 'good' : 'neutral'}>{r.is_active ? 'Active' : 'Inactive'}</Pill>
  };
  const name = {
    key: 'name',
    label: 'Name',
    render: r => <strong>{r.name}</strong>
  };
  let columns = kind === 'products' ? [
    {
      key: 'name',
      label: 'Product',
      render: r => <div className="actions">
        {r.image ? <img
          src={r.image}
          alt=""
          className="w-9 h-9 object-contain rounded"
        /> : <Package size={22} className="text-slate-400" />}
        <div>
          <strong>{r.name}</strong>
          <div className="muted text-xs">{r.sku}</div>
        </div>
      </div>
    },
    { key: 'category_name', label: 'Category' },
    ...(manager ? [{
      key: 'cost_price',
      label: 'Cost',
      render: r => money(r.cost_price)
    }] : []),
    {
      key: 'selling_price',
      label: 'Price',
      render: r => money(r.selling_price)
    },
    {
      key: 'stock_quantity',
      label: 'Stock',
      render: r => <Pill tone={r.stock_quantity <= r.low_stock_threshold ? 'warn' : 'good'}>{r.stock_quantity}</Pill>
    },
    active
  ] : kind === 'categories' ? [
    { key: 'id', label: 'ID' },
    name
  ] : [
    name,
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    active
  ];
  if (manager)
    columns.push({
      key: 'actions',
      label: 'Actions',
      render: r => <Button variant="secondary" onClick={() => open(r)}>
        <Pencil size={14} /> Edit</Button>
    });
  return <>
    <Heading title={config.title} subtitle={config.subtitle}>
      {manager && <Button onClick={() => open()}>
        <Plus size={17} /> Add {kind === 'categories' ? 'category' : kind.slice(0, -1)}
      </Button>}
    </Heading>
    <section className="panel">
      <div className="toolbar">
        <Search size={18} className="muted" />
        <input
          className="control"
          placeholder={`Search ${kind}…`}
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            list.setPage(1);
          }}
        />
        {kind === 'products' && <select
          className="control"
          value={category}
          onChange={e => {
            setCategory(e.target.value);
            list.setPage(1);
          }}
        >
          <option value="">All categories</option>
          {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>}
      </div>
      <ErrorMessage error={lookupError} />
      <ListBody list={list} columns={columns} />
    </section>
    {edit && <Modal title={edit.id ? 'Edit record' : 'New record'} onClose={() => !busy && setEdit(null)}>
      <form onSubmit={save}>
        <ErrorMessage error={error} />
        <div className="form-grid">
          {config.fields.map(([k, label, type, required]) => <Field key={k} label={label}>
            {type === 'category' ? <select
              required
              value={form[k]}
              onChange={e => change(k, e.target.value)}
            >
              <option value="">Select category</option>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select> : type === 'checkbox' ? <input
              className="w-5 h-5"
              type="checkbox"
              checked={Boolean(form[k])}
              onChange={e => change(k, e.target.checked)}
            /> : type === 'file' ? <input
              type="file"
              accept="image/*"
              onChange={e => change(k, e.target.files?.[0])}
            /> : type === 'textarea' ? <textarea value={form[k] || ''} onChange={e => change(k, e.target.value)} /> : <input
              type={type === 'money' ? 'number' : type}
              min={['money', 'number'].includes(type) ? 0 : undefined}
              step={type === 'money' ? '0.01' : type === 'number' ? '1' : undefined}
              required={required}
              value={form[k] ?? ''}
              onChange={e => change(k, e.target.value)}
            />}
          </Field>)}
        </div>
        {kind === 'products' && <p className="notice mt-4">Stock is changed through purchases, checkout, refunds and inventory adjustments. To retire a product, uncheck Active.</p>}
        <div className="form-actions">
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setEdit(null)}
          >Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save record'}</Button>
        </div>
      </form>
    </Modal>}
  </>;
}
