import axios from 'axios';

import { publicApi } from './api';


// Wait until Django and PostgreSQL are available
export async function waitForBackend(signal) {

    try {

        const { data } = await publicApi.get(
            'health/',
            {
                signal
            }
        );


        if (
            data?.status !== 'success' ||
            data?.database !== 'connected'
        ) {

            throw new Error(
                'SmartPOS server is not ready.'
            );

        }


        return true;

    } catch (error) {

        if (axios.isCancel(error) || signal?.aborted) {

            throw error;

        }


        throw new Error(
            'SmartPOS server is temporarily unavailable. Please try again.',
            { cause: error }
        );

    }

}