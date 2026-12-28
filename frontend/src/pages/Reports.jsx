import { useEffect, useState } from 'react';
import { Download, Banknote, TrendingUp, Package, Boxes } from 'lucide-react';
import api from '../services/api';
import {
  Heading,
  Button,
  Field,
  Metric,
  ErrorMessage,
  Loading,
  Table
} from '../components/ui';
import { money, today, downloadCSV } from '../utils/format';
export default function Reports() {
  const [start, setStart] = useState(today),
    [end, setEnd] = useState(today),
    [sales, setSales] = useState(null),
    [inventory, setInventory] = useState(null),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  async function load(a = start, b = end) {
    setBusy(true);
    setError(null);
    setSales(null);
    setInventory(null);
    try {
      const [s, i] = await Promise.all([api.get('reports/sales/', { params: { start: a, end: b } }), api.get('reports/inventory/')]);
      setSales(s.data);
      setInventory(i.data);
    }
    catch (e) {
      setError(e);
    }
    finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function exportSales() {
    downloadCSV('smartpos-sales-summary.csv', ['Start', 'End', 'Sale count', 'Sales total', 'Refund total', 'Net sales', 'Estimated gross profit'], [[
      sales.start,
      sales.end,
      sales.sale_count,
      sales.sales_total,
      sales.refund_total,
      sales.net_sales,
      sales.estimated_gross_profit
    ]]);
  }
  return <>
    <Heading title="Reports" subtitle="Review sales performance and current inventory valuation." />
    <section className="panel mb-5">
      <form className="flex gap-3 flex-wrap items-end" onSubmit={e => {
        e.preventDefault();
        load();
      }}>
        <Field label="From">
          <input
            required
            type="date"
            value={start}
            max={end}
            onChange={e => setStart(e.target.value)}
          />
        </Field>
        <Field label="To">
          <input
            required
            type="date"
            value={end}
            min={start}
            onChange={e => setEnd(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={busy}>Apply dates</Button>
        <Button
          variant="secondary"
          disabled={!sales || busy}
          onClick={exportSales}
        >
          <Download size={16} /> Sales CSV</Button>
      </form>
    </section>
    <ErrorMessage error={error} />
    {busy && <Loading />}
    {sales && <>
      <div className="metric-grid">
        <Metric
          label="Sales total"
          value={money(sales.sales_total)}
          icon={Banknote}
        />
        <Metric label="Refund total" value={money(sales.refund_total)} />
        <Metric label="Net sales" value={money(sales.net_sales)} />
        <Metric
          label="Estimated gross profit"
          value={money(sales.estimated_gross_profit)}
          icon={TrendingUp}
        />
      </div>
      <section className="panel mb-5">
        <h2>Sales summary · {sales.start} to {sales.end}</h2>
        <Table
          rows={[sales]}
          columns={[
            { key: 'sale_count', label: 'Transactions' },
            {
              key: 'sales_total',
              label: 'Sales',
              render: r => money(r.sales_total)
            },
            {
              key: 'refund_total',
              label: 'Refunds',
              render: r => money(r.refund_total)
            },
            {
              key: 'net_sales',
              label: 'Net',
              render: r => money(r.net_sales)
            },
            {
              key: 'estimated_gross_profit',
              label: 'Estimated profit',
              render: r => money(r.estimated_gross_profit)
            }
          ]}
        />
      </section>
    </>}
    {inventory && <>
      <div className="page-heading">
        <div>
          <h2>Current inventory</h2>
          <p className="muted">Live snapshot, independent of the report date range.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => downloadCSV('smartpos-inventory-summary.csv', ['Products', 'Units', 'Low stock', 'Estimated inventory value'], [[inventory.products, inventory.units, inventory.low_stock, inventory.estimated_inventory_value]])}
        >
          <Download size={16} /> Inventory CSV</Button>
      </div>
      <div className="metric-grid">
        <Metric
          label="Active products"
          value={inventory.products}
          icon={Package}
        />
        <Metric
          label="Total units"
          value={inventory.units}
          icon={Boxes}
        />
        <Metric label="Low stock" value={inventory.low_stock} />
        <Metric label="Estimated inventory value" value={money(inventory.estimated_inventory_value)} />
      </div>
    </>}
  </>;
}
