import axios from 'axios';

import { publicApi } from './api';

import { useShop } from '../store/shopStore';


// Customer API
export const shopApi = axios.create({

    baseURL: publicApi.defaults.baseURL,

    timeout: 15000,

    headers: {
        Accept: 'application/json'
    }

});


// Automatically attach customer token
shopApi.interceptors.request.use((config) => {

    const token = useShop.getState().token;

    if (token) {

        config.headers.Authorization = `Shop ${token}`;

    }

    return config;

});


// Handle expired customer sessions
shopApi.interceptors.response.use(

    (response) => response,

    (error) => {

        const token = useShop.getState().token;

        if (
            error.response?.status === 401 &&
            token &&
            error.config?.headers?.Authorization === `Shop ${token}`
        ) {

            useShop.getState().clear();

        }

        return Promise.reject(error);

    }

);


// Customer login and registration
export async function customerSignIn(mode, values) {

    const response = await publicApi.post(
        `shop/auth/${mode}/`,
        values
    );

    const { token, account } = response.data;

    useShop.getState().setSession(
        token,
        account
    );

    return account;

}


// Customer logout
export async function customerSignOut() {

    try {

        await shopApi.post('shop/auth/logout/');

    } finally {

        useShop.getState().clear();

    }

}


// Public products
export async function getProducts(params = {}, signal) {

    const response = await publicApi.get(
        'shop/products/',
        { params, signal }
    );

    return response.data;

}


// Public categories
export async function publicCategories() {

    const categories = [];

    let page = 1;

    while (true) {

        const response = await publicApi.get(
            'shop/categories/',
            { params: { page } }
        );

        const data = response.data;

        categories.push(...data.results);

        if (!data.next) {
            return categories;
        }

        page += 1;

    }

}

// Create customer online order
export async function createOrder(values) {

    const response = await shopApi.post(
        'shop/orders/',
        values
    );

    return response.data;

}

// Get customer orders
export async function getOrders(page = 1) {

    const response = await shopApi.get(
        'shop/orders/',
        {
            params: { page }
        }
    );

    return response.data;

}


// Cancel pending order
export async function cancelOrder(id) {

    const response = await shopApi.post(
        `shop/orders/${id}/cancel/`
    );

    return response.data;

}

const SHOP_EMAIL_AUTH_URL =
    import.meta.env.VITE_SHOP_AUTH_URL ||
    'http://127.0.0.1:8000/api/v1/shop/auth';


async function postEmailAuth(endpoint, payload) {

    const response = await fetch(
        `${SHOP_EMAIL_AUTH_URL}/${endpoint}/`,
        {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(payload)
        }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {

        const message =
            data?.detail ||
            Object.values(data || {})
                .flat()
                .find(value => typeof value === 'string') ||
            'Something went wrong. Please try again.';

        throw new Error(message);
    }

    return data;
}


export function sendRegistrationOTP(email) {

    return postEmailAuth(
        'send-otp',
        { email }
    );
}


export function verifyRegistrationOTP(email, code) {

    return postEmailAuth(
        'verify-email',
        { email, code }
    );
}


export function registerVerifiedCustomer(payload) {

    return postEmailAuth(
        'register',
        payload
    );
}


export function requestPasswordReset(email) {

    return postEmailAuth(
        'forgot-password',
        { email }
    );

}


export function resetCustomerPassword(payload) {

    return postEmailAuth(
        'reset-password',
        payload
    );

}


async function customerProfileRequest(
    token,
    method = 'GET',
    payload = null,
    signal
) {

    const response = await fetch(
        `${SHOP_EMAIL_AUTH_URL}/me/`,
        {
            method,

            headers: {
                'Authorization': `Shop ${token}`,
                'Content-Type': 'application/json'
            },

            body: payload
                ? JSON.stringify(payload)
                : undefined,

            signal
        }
    );

    const data = await response.json().catch(
        () => null
    );

    if (!response.ok) {

        const message =
            data?.detail ||
            data?.name?.[0] ||
            `Profile request failed (HTTP ${response.status}).`;

        throw new Error(message);
    }

    return data;
}


export function getCustomerProfile(token, signal) {

    return customerProfileRequest(
        token,
        'GET',
        null,
        signal
    );

}


export function updateCustomerProfile(token, payload) {

    return customerProfileRequest(
        token,
        'PATCH',
        payload
    );

}


export async function changeCustomerPassword(
    token,
    payload
) {

    const response = await fetch(
        `${SHOP_EMAIL_AUTH_URL}/change-password/`,
        {
            method: 'POST',

            headers: {
                'Authorization': `Shop ${token}`,
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(payload)
        }
    );

    const data = await response.json().catch(
        () => null
    );

    if (!response.ok) {

        const message =
            data?.detail ||
            Object.values(data || {})
                .flat()
                .find(value => typeof value === 'string') ||
            `Request failed (HTTP ${response.status}).`;

        throw new Error(message);
    }

    return data;

}

const WISHLIST_URL =
    SHOP_EMAIL_AUTH_URL.replace(/\/auth\/?$/, '') +
    '/wishlist/';


async function wishlistRequest(token, path = '', options = {}) {

    const response = await fetch(
        `${WISHLIST_URL}${path}`,
        {
            ...options,

            headers: {
                'Authorization': `Shop ${token}`,
                'Content-Type': 'application/json'
            }
        }
    );

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {

        throw new Error(
            data?.detail ||
            data?.product?.[0] ||
            'Unable to process wishlist request.'
        );

    }

    return data;

}


// Get customer wishlist
export function getWishlist(token) {

    return wishlistRequest(token);

}


// Add product
export function addWishlistItem(token, productId) {

    return wishlistRequest(token, '', {

        method: 'POST',

        body: JSON.stringify({
            product: productId
        })

    });

}


// Remove product
export function removeWishlistItem(token, productId) {

    return wishlistRequest(token, `${productId}/`, {

        method: 'DELETE'

    });

}

// Validate customer coupon
export async function validateCoupon(values) {

    const response = await shopApi.post(
        'shop/coupons/validate/',
        values
    );

    return response.data;

}

// Get online payment status
export async function getOrderPayment(orderId, signal) {

    const response = await shopApi.get(
        `shop/orders/${orderId}/payment/`,
        { signal }
    );

    return response.data;

}


// Initiate KHQR payment
export async function initiateOrderPayment(orderId) {

    const response = await shopApi.post(
        `shop/orders/${orderId}/payment/initiate/`
    );

    return response.data;

}


// Verify KHQR payment
export async function verifyOrderPayment(orderId) {

    const response = await shopApi.post(
        `shop/orders/${orderId}/payment/verify/`
    );

    return response.data;

}