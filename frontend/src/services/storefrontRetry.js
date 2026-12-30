import axios from 'axios';


const RETRY_DELAYS = [
    5000,
    15000,
    30000
];


// Only retry public storefront GET requests
const STOREFRONT_ENDPOINTS = new Set([

    'health/',
    'shop/banners/',
    'shop/product-collections/',
    'shop/promotions/',
    'shop/best-sellers/',
    'shop/catalog/',
    'shop/categories/',
    'shop/products/'

]);


// Wait before retrying
function wait(milliseconds, signal) {

    return new Promise((resolve, reject) => {

        if (signal?.aborted) {

            reject(new axios.CanceledError());

            return;
        }

        function cancel() {

            clearTimeout(timer);

            signal?.removeEventListener('abort', cancel);

            reject(new axios.CanceledError());

        }

        const timer = setTimeout(() => {

            signal?.removeEventListener('abort', cancel);

            resolve();

        }, milliseconds);

        signal?.addEventListener(
            'abort',
            cancel,
            { once: true }
        );

    });

}


// Check whether a request can be retried
function canRetry(error) {

    const config = error.config;

    if (
        !config ||
        axios.isCancel(error) ||
        config.signal?.aborted
    ) {
        return false;
    }

    if (config.method?.toLowerCase() !== 'get') {

        return false;

    }

    const path = (config.url || '')
        .split('?')[0]
        .replace(/^\//, '');

    if (!STOREFRONT_ENDPOINTS.has(path)) {

        return false;

    }

    const status = error.response?.status;

    if ([502, 503, 504].includes(status)) {

        return true;

    }

    return !error.response && [

        'ERR_NETWORK',
        'ECONNABORTED',
        'ETIMEDOUT'

    ].includes(error.code);

}


// Install automatic retry
export function installStorefrontRetry(client) {

    client.interceptors.response.use(

        response => response,

        async error => {

            if (!canRetry(error)) {

                throw error;

            }

            const config = error.config;

            const count = config._storefrontRetryCount || 0;

            if (count >= RETRY_DELAYS.length) {

                throw error;

            }

            config._storefrontRetryCount = count + 1;

            await wait(
                RETRY_DELAYS[count],
                config.signal
            );

            return client.request(config);

        }

    );

}