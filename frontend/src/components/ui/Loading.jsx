import { LoaderCircle } from 'lucide-react';

export function Loading() {
  return <div className="empty">
    <LoaderCircle className="animate-spin" size={26} /> Loading…</div>;
}
