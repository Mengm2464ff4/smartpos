import { useState } from 'react';
import { Heading, ListBody, useList } from '../components/ui';
import { money, dateTime, paymentLabel } from '../utils/format';
export default function Ledgers({ kind }) {
  const [method, setMethod] = useState(''),
    payment = kind === 'payments',
    list = useList(`${kind}/`, payment && method ? { method } : {});
  return <>
    <Heading
      title={payment ? 'Payments' : 'Refunds'}
      subtitle={payment ? 'Recorded payment transactions.' : 'Audit history of approved product returns.'}
    />
    <section className="panel">
      {payment && <div className="toolbar">
        <select
          className="control"
          value={method}
          onChange={e => {
            setMethod(e.target.value);
            list.setPage(1);
          }}
        >
          <option value="">All methods</option>
          {['CASH', 'DEMO_QR', 'DEMO_CARD'].map(m => <option key={m} value={m}>{paymentLabel(m)}</option>)}
        </select>
      </div>}
      <ListBody
        list={list}
        columns={payment ? [
          { key: 'id', label: 'ID' },
          { key: 'sale', label: 'Sale ID' },
          {
            key: 'method',
            label: 'Method',
            render: r => paymentLabel(r.method)
          },
          {
            key: 'amount',
            label: 'Amount',
            render: r => money(r.amount)
          },
          {
            key: 'received',
            label: 'Received',
            render: r => money(r.received)
          },
          {
            key: 'change',
            label: 'Change',
            render: r => money(r.change)
          },
          {
            key: 'created_at',
            label: 'Date',
            render: r => dateTime(r.created_at)
          }
        ] : [
          { key: 'id', label: 'ID' },
          { key: 'item', label: 'Sale item ID' },
          { key: 'quantity', label: 'Qty' },
          {
            key: 'amount',
            label: 'Refund',
            render: r => money(r.amount)
          },
          { key: 'reason', label: 'Reason' },
          { key: 'approved_by', label: 'Approved by' },
          {
            key: 'created_at',
            label: 'Date',
            render: r => dateTime(r.created_at)
          }
        ]}
      />
    </section>
  </>;
}
