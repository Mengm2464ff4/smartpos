import { useEffect, useState } from 'react';
import api, { unpack } from '../../services/api';

export function useList(path, params = {}, enabled = true) {
  const [page, setPage] = useState(1),
    [version, setVersion] = useState(0),
    [data, setData] = useState({ results: [], count: 0 }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(null);
  const key = JSON.stringify(params);
  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    const c = new AbortController();
    setLoading(true);
    setError(null);
    api.get(path, { params: { ...JSON.parse(key), page }, signal: c.signal }).then(r => setData(unpack(r.data))).catch(e => {
      if (!c.signal.aborted)
        setError(e);
    }).finally(() => {
      if (!c.signal.aborted)
        setLoading(false);
    });
    return () => c.abort();
  }, [path, key, page, version, enabled]);
  return {
    data,
    rows: data.results || [],
    loading,
    error,
    page,
    setPage,
    reload: () => setVersion(v => v + 1)
  };
}
