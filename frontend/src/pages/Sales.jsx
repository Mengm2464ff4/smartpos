import { useState } from 'react';
import { ReceiptText, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth, isManager } from '../store/authStore';
import {
  Heading,
  Button,
  Field,
  Modal,
  ErrorMessage,
  ListBody,
  useList,
  Loading
} from '../components/ui';
import Receipt from '../components/Receipt';
import { money, dateTime, paymentLabel } from '../utils/format';
export default function Sales() {
  const manager = isManager(useAuth(s => s.user)),
    list = useList('sales/'),
    [detail, setDetail] = useState(null),
    [view, setView] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(null),
    [refund, setRefund] = useState(null),
    [qty, setQty] = useState(1),
    [reason, setReason] = useState(''),
    [busy, setBusy] = useState(false);
  async function open(id) {
    setView(true);
    setLoading(true);
    setDetail(null);
    setError(null);
    try {
      const { data } = await api.get(`sales/${id}/receipt/`);
      setDetail(data);
    }
    catch (e) {
      setError(e);
    }
    finally {
      setLoading(false);
    }
  }
  const remaining = i => i.quantity - (i.refunds || []).reduce((s, r) => s + r.quantity, 0);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(`sales/${detail.id}/refund/`, { item: refund.id, quantity: Number(qty), reason });
      toast.success('Refund recorded');
      setRefund(null);
      list.reload();
      await open(detail.id);
    }
    catch (e) {
      setError(e);
      if (!e.response || e.response.status >= 500)
        toast.error('Review sale refunds before retrying.');
    }
    finally {
      setBusy(false);
    }
  }
  return <>
    <Heading title="Sales history" subtitle="Review sales, print receipts and manage returns." />
    <section className="panel">
      <ListBody
        list={list}
        columns={[
          { key: 'receipt_number', label: 'Receipt' },
          {
            key: 'customer',
            label: 'Customer',
            render: r => r.customer ? `#${r.customer}` : 'Walk-in'
          },
          { key: 'cashier', label: 'Cashier' },
          {
            key: 'created_at',
            label: 'Date',
            render: r => dateTime(r.created_at)
          },
          {
            key: 'total',
            label: 'Total',
            render: r => money(r.total)
          },
          {
            key: 'payment',
            label: 'Payment',
            render: r => paymentLabel(r.payment?.method)
          },
          {
            key: 'actions',
            label: 'Actions',
            render: r => <Button variant="secondary" onClick={() => open(r.id)}>
              <ReceiptText size={15} /> View receipt</Button>
          }
        ]}
      />
    </section>
    {view && <Modal title="Sale details" onClose={() => {
      if (!busy) {
        setView(false);
        setRefund(null);
      }
    }}>
      <ErrorMessage error={error} />
      {loading ? <Loading /> : detail && <>
        <Receipt sale={detail} />
        {manager && <div className="no-print stack mt-4">
          <h2>Return products</h2>
          {detail.items.map(i => <div key={i.id} className="total-line">
            <span>{i.product_name} · {remaining(i)} refundable</span>
            <Button
              variant="secondary"
              disabled={!remaining(i) || busy}
              onClick={() => {
                setRefund(i);
                setQty(1);
                setReason('');
                setError(null);
              }}
            >
              <RotateCcw size={14} /> Refund</Button>
          </div>)}
          {refund && <form className="stack" onSubmit={submit}>
            <Field label={`Quantity for ${refund.product_name}`}>
              <input
                required
                type="number"
                min="1"
                max={remaining(refund)}
                value={qty}
                onChange={e => setQty(e.target.value)}
              />
            </Field>
            <Field label="Reason">
              <textarea
                required
                maxLength="250"
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
            </Field>
            <p className="notice">The backend calculates the actual refundable amount and restores stock. This records a return; it does not send money through a payment gateway.</p>
            <Button
              type="submit"
              variant="danger"
              disabled={busy}
            >{busy ? 'Recording…' : 'Confirm refund'}</Button>
          </form>}
        </div>}
      </>}
    </Modal>}
  </>;
}
