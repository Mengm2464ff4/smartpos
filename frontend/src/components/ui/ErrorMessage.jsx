import { AlertCircle } from 'lucide-react';
import { errorText } from '../../services/api';

export function ErrorMessage({ error }) {
  return error ? <div className="error" role="alert">
    <AlertCircle size={18} />
    <span>{typeof error === 'string' ? error : errorText(error)}</span>
  </div> : null;
}
