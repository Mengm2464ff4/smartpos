import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  TrendingUp,
  Package,
  AlertTriangle,
  ShoppingCart,
  RefreshCw
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import api from '../services/api';
import {
  Heading,
  Metric,
  Loading,
  ErrorMessage,
  Button,
  Table,
  ListBody,
  useList
} from '../components/ui';
import { money, dateTime, today } from '../utils/format';
export default function Dashboard() {
  const [data, setData] = useState(null),
    [error, setError] = useState(null),
    [version, setVersion] = useState(0);
  const sales = useList('sales/');
  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    api.get('dashboard/').then(r => live && setData(r.data)).catch(e => live && setError(e));
    return () => {
      live = false;
    };
  }, [version]);
  const d = data?.today;
  return <>
    <Heading title="Dashboard" subtitle={`Business overview · ${today()}`}>
      <Button variant="secondary" onClick={() => {
        setVersion(v => v + 1);
        sales.reload();
      }}>
        <RefreshCw size={16} /> Refresh</Button>
      <Link className="btn btn-primary" to="/pos">
        <ShoppingCart size={17} /> New sale</Link>
    </Heading>
    <ErrorMessage error={error} />
    {!data && !error && <Loading />}
    {data && <>
      <div className="metric-grid">
        <Metric
          label="Net sales today"
          value={money(d.net_sales)}
          icon={Banknote}
          detail={`${d.sale_count} transactions`}
        />
        <Metric
          label="Estimated gross profit"
          value={money(d.estimated_gross_profit)}
          icon={TrendingUp}
          detail="After refunds, before expenses"
        />
        <Metric
          label="Active products"
          value={data.products}
          icon={Package}
        />
        <Metric
          label="Low stock"
          value={data.low_stock}
          icon={AlertTriangle}
          detail="At or below threshold"
        />
      </div>
      <div className="two-col mb-5">
        <section className="panel">
          <div className="panel-title">
            <h2>Today's sales breakdown</h2>
          </div>
          <div style={{ height: 235 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Sales', amount: Number(d.sales_total) },
                { name: 'Refunds', amount: Number(d.refund_total) },
                { name: 'Net sales', amount: Number(d.net_sales) },
                { name: 'Profit', amount: Number(d.estimated_gross_profit) }
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => money(v)} />
                <Bar
                  dataKey="amount"
                  fill="#0d766e"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel stack">
          <h2>Quick actions</h2>
          <Link className="btn btn-secondary" to="/products">Manage products →</Link>
          <Link className="btn btn-secondary" to="/purchases">Receive a purchase →</Link>
          <Link className="btn btn-secondary" to="/inventory">Review low stock →</Link>
          <Link className="btn btn-secondary" to="/reports">View reports →</Link>
        </section>
      </div>
    </>}
    <section className="panel">
      <div className="panel-title">
        <h2>Recent sales</h2>
        <Link className="link" to="/sales">All sales</Link>
      </div>
      <ListBody
        list={sales}
        columns={[
          { key: 'receipt_number', label: 'Receipt' },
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
            render: r => r.payment?.method || '—'
          }
        ]}
      />
    </section>
  </>;
}
