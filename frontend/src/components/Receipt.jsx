import { Store, Printer } from 'lucide-react';
import { Button } from './ui';
import { dateTime, money, paymentLabel } from '../utils/format';
export default function Receipt({ sale }) {
  return <>
    <div className="receipt">
      <div className="flex flex-col items-center gap-2 mb-5">
        <Store size={30} />
        <h2>SmartPOS</h2>
        <strong>{sale.receipt_number}</strong>
        <span className="muted">{dateTime(sale.created_at)}</span>
        <span className="muted">Cashier #{sale.cashier} · {sale.customer ? `Customer #${sale.customer}` : 'Walk-in'}</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map(i => <tr key={i.id}>
            <td>
              {i.product_name}
              <div className="muted text-xs">{money(i.unit_price)} each</div>
            </td>
            <td>{i.quantity}</td>
            <td>{money(i.net_total)}</td>
          </tr>)}
        </tbody>
      </table>
      <div className="total-line">
        <span>Subtotal</span>
        <span>{money(sale.subtotal)}</span>
      </div>
      <div className="total-line">
        <span>Discount</span>
        <span>{money(sale.discount)}</span>
      </div>
      <div className="total-line">
        <strong>Total</strong>
        <h2>{money(sale.total)}</h2>
      </div>
      {sale.payment && <>
        <div className="divider" />
        <div className="total-line">
          <span>Payment</span>
          <span>{paymentLabel(sale.payment.method)}</span>
        </div>
        <div className="total-line">
          <span>Received</span>
          <span>{money(sale.payment.received)}</span>
        </div>
        <div className="total-line">
          <span>Change</span>
          <strong>{money(sale.payment.change)}</strong>
        </div>
      </>}
      {sale.items.some(i => i.refunds?.length > 0) && <div className="notice">Refunded: {money(sale.items.flatMap(i => i.refunds || []).reduce((s, r) => s + Number(r.amount), 0))}
      </div>}
      <p className="text-center muted mt-5">Thank you for shopping with us!</p>
    </div>
    <Button className="w-full no-print" onClick={() => window.print()}>
      <Printer size={17} /> Print receipt</Button>
  </>;
}
