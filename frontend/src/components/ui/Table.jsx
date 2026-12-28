import { Empty } from './Empty';

export function Table({ columns, rows }) {
  return <div className="table-scroll">
    <table>
      <thead>
        <tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => <tr key={r.id ?? i}>
          {columns.map(c => <td key={c.key}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}
        </tr>)}
      </tbody>
    </table>
    {!rows.length && <Empty />}
  </div>;
}
