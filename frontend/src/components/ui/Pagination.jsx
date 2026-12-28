import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export function Pagination({ page, setPage, data }) {
  return <div className="pagination">
    <span>{data.count ?? 0} records · Page {page}</span>
    <div className="actions">
      <Button
        variant="secondary"
        disabled={!data.previous}
        onClick={() => setPage(p => p - 1)}
      >
        <ChevronLeft size={16} /> Previous</Button>
      <Button
        variant="secondary"
        disabled={!data.next}
        onClick={() => setPage(p => p + 1)}
      >Next <ChevronRight size={16} />
      </Button>
    </div>
  </div>;
}
