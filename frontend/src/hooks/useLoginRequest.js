import {
    useEffect,
    useRef,
    useState
} from 'react';

import { waitForBackend } from '../services/backendService';


export default function useLoginRequest() {

    const activeRequest = useRef(null);

    const [phase, setPhase] = useState('idle');


    // Cancel backend readiness checking when leaving the page
    useEffect(() => {

        return () => {

            activeRequest.current?.abort();

            activeRequest.current = null;

        };

    }, []);


    async function run(action, onError) {

        // Prevent duplicate login submissions
        if (activeRequest.current) return;


        const controller = new AbortController();

        activeRequest.current = controller;


        setPhase('connecting');


        try {

            // Wait for Django and PostgreSQL
            await waitForBackend(controller.signal);


            if (controller.signal.aborted) return;


            setPhase('signing-in');


            // Execute authentication only once
            await action(controller.signal);

        } catch (error) {

            if (controller.signal.aborted) return;


            if (
                !error.response &&
                [
                    'ECONNABORTED',
                    'ETIMEDOUT',
                    'ERR_NETWORK'
                ].includes(error.code)
            ) {

                onError(

                    new Error(
                        'The sign-in connection was interrupted. Please try again.'
                    )

                );

            } else {

                onError(error);

            }

        } finally {

            if (activeRequest.current === controller) {

                activeRequest.current = null;

                setPhase('idle');

            }

        }

    }


    return {

        busy: phase !== 'idle',

        connecting: phase === 'connecting',

        run

    };

}