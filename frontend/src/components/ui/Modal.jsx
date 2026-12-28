import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const handler = e => {
      if (e.key === 'Escape')
        onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);
  return <div className="modal-backdrop">
    <section
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="modal"
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <Button
          variant="ghost"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={20} />
        </Button>
      </div>
      {children}
    </section>
  </div>;
}
