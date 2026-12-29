import axios from 'axios';

import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from 'vitest';

import { installStorefrontRetry } from './storefrontRetry';


// Create a simulated API client
function createClient(statuses) {

    let index = 0;


    const adapter = vi.fn(async config => {

        const status = statuses[
            Math.min(index++, statuses.length - 1)
        ];


        // Simulate network errors
        if (typeof status === 'string') {

            throw new axios.AxiosError(
                'Connection failed',
                status,
                config
            );

        }


        const response = {

            status,

            statusText: String(status),

            headers: {},

            config,

            data: {
                results: [{ id: 1 }]
            }

        };


        // Simulate unsuccessful HTTP responses
        if (status >= 400) {

            throw new axios.AxiosError(
                'Request failed',
                'ERR_BAD_RESPONSE',
                config,
                undefined,
                response
            );

        }


        return response;

    });


    const client = axios.create({
        adapter
    });


    installStorefrontRetry(client);


    return {
        client,
        adapter
    };

}


describe('Storefront automatic retry', () => {

    beforeEach(() => {

        vi.useFakeTimers();

    });


    afterEach(() => {

        vi.useRealTimers();

    });


    // Temporary server failures
    it.each([502, 503, 504])(

        'retries HTTP %s and recovers successfully',

        async status => {

            const { client, adapter } = createClient([
                status,
                200
            ]);


            const request = client.get('shop/catalog/');

            await vi.runAllTimersAsync();


            const response = await request;

            expect(response.status).toBe(200);

            expect(adapter).toHaveBeenCalledTimes(2);

        }

    );


    // Network failures and timeouts
    it.each([
        'ERR_NETWORK',
        'ECONNABORTED',
        'ETIMEDOUT'
    ])(

        'recovers from %s',

        async code => {

            const { client, adapter } = createClient([
                code,
                200
            ]);


            const request = client.get('shop/banners/');

            await vi.runAllTimersAsync();


            const response = await request;

            expect(response.status).toBe(200);

            expect(adapter).toHaveBeenCalledTimes(2);

        }

    );


    // Prevent infinite retries
    it('stops after three automatic retries', async () => {

        const { client, adapter } = createClient([503]);


        const request = client
            .get('shop/catalog/')
            .catch(error => error);


        await vi.runAllTimersAsync();


        const error = await request;


        expect(error.response.status).toBe(503);

        expect(adapter).toHaveBeenCalledTimes(4);

    });


    // Do not retry unrelated HTTP failures
    it.each([400, 401, 404, 500])(

        'does not retry HTTP %s',

        async status => {

            const { client, adapter } = createClient([status]);


            const request = client
                .get('shop/catalog/')
                .catch(error => error);


            await vi.runAllTimersAsync();


            const error = await request;


            expect(error.response.status).toBe(status);

            expect(adapter).toHaveBeenCalledTimes(1);

        }

    );


    // Do not retry POST requests
    it('does not retry POST requests', async () => {

        const { client, adapter } = createClient([503]);


        const request = client
            .post('shop/catalog/', {})
            .catch(error => error);


        await vi.runAllTimersAsync();


        const error = await request;


        expect(error.response.status).toBe(503);

        expect(adapter).toHaveBeenCalledTimes(1);

    });


    // Protect non-storefront endpoints
    it('does not retry unrelated endpoints', async () => {

        const { client, adapter } = createClient([503]);


        const request = client
            .get('auth/me/')
            .catch(error => error);


        await vi.runAllTimersAsync();


        const error = await request;


        expect(error.response.status).toBe(503);

        expect(adapter).toHaveBeenCalledTimes(1);

    });


    // Cancel retry when the customer leaves the page
    it('cancels a pending retry when aborted', async () => {

        const { client, adapter } = createClient([503]);

        const controller = new AbortController();


        const request = client
            .get('shop/catalog/', {
                signal: controller.signal
            })
            .catch(error => error);


        await vi.advanceTimersByTimeAsync(0);


        controller.abort();


        await vi.runAllTimersAsync();


        const error = await request;


        expect(axios.isCancel(error)).toBe(true);

        expect(adapter).toHaveBeenCalledTimes(1);

    });

});