import {
    useCallback,
    useEffect,
    useState
} from 'react';


export default function useStorefront(fetchData) {

    const [data, setData] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState(null);

    const [revision, setRevision] = useState(0);


    // Allow customers to retry manually
    const retry = useCallback(() => {

        setRevision(value => value + 1);

    }, []);


    // Load storefront content
    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);

        setError(null);


        async function load() {

            try {

                const result = await fetchData(
                    controller.signal
                );

                if (!controller.signal.aborted) {

                    setData(result);

                }

            } catch {

                if (!controller.signal.aborted) {

                    setError(
                        'Unable to connect to the store.'
                    );

                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        }


        load();

        return () => controller.abort();

    }, [fetchData, revision]);


    return {
        data,
        loading,
        error,
        retry
    };

}