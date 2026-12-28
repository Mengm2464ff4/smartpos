const currency = import.meta.env.VITE_CURRENCY || 'USD';
export const money = v => v === null || v === undefined ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(v));
export const dateTime = v => v ? new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Phnom_Penh'
}).format(new Date(v)) : '—';
export const today = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
export const paymentLabel = v => ({
  CASH: 'Cash',
  DEMO_QR: 'Demo QR',
  DEMO_CARD: 'Demo card'
}[v] || v);
export const cents = v => Math.round(Number(v) * 100);
export const decimal = v => (v / 100).toFixed(2);
export function downloadCSV(filename, headers, rows) {
  const cell = v => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number')
      s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const blob = new Blob([[headers, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
