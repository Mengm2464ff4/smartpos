import { useEffect, useState } from 'react';
import { useAuth } from './store/authStore';
import { restore } from './services/authService';
import { Button, ErrorMessage, Loading } from './components/ui';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  const ready = useAuth((state) => state.ready);
  const clear = useAuth((state) => state.clear);
  const [error, setError] = useState(null);

  function start() {
    setError(null);
    restore().catch(setError);
  }

  useEffect(() => {
    start();
  }, []);

  if (!ready) {
    return (
      <div className="full-center">
        <h1>SmartPOS</h1>
        {error ? (
          <>
            <ErrorMessage error={error} />
            <Button onClick={start}>Retry connection</Button>
            <Button variant="secondary" onClick={clear}>Sign in again</Button>
          </>
        ) : (
          <Loading />
        )}
      </div>
    );
  }

  return <AppRoutes />;
}
