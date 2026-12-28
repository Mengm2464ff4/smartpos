import { useEffect, useState } from 'react';

export default function useStorefront(fetchData) {

    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {

        const controller = new AbortController();

        async function load() {
            try {
                const result = await fetchData(controller.signal);

                if (!controller.signal.aborted) {
                    setData(result);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError('Unable to load storefront content.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => controller.abort();

    }, [fetchData]);

    return { data, loading, error };
}