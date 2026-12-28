import { PackageOpen } from 'lucide-react';

export function Empty({ text = 'No records found.' }) {
  return <div className="empty">
    <PackageOpen size={28} />
    {text}
  </div>;
}
