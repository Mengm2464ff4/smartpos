import { publicApi } from './api';


const SHOP_URL = (
    import.meta.env.VITE_SHOP_AUTH_URL ||
    'http://127.0.0.1:8000/api/v1/shop/auth'
).replace(/\/auth\/?$/, '');


// Get public product reviews
export async function getProductReviews(
    productId,
    page = 1,
    signal
) {

    const { data } = await publicApi.get(
        `shop/products/${productId}/reviews/`,
        {
            params: { page },
            signal
        }
    );

    return data;

}


// Customer review requests
async function reviewRequest(
    productId,
    token,
    options = {}
) {

    const response = await fetch(

        `${SHOP_URL}/products/${productId}/my-review/`,

        {
            ...options,

            headers: {
                Authorization: `Shop ${token}`,
                'Content-Type': 'application/json'
            }
        }

    );

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {

        const message =
            data?.detail ||
            Object.values(data || {})
                .flat()
                .find(value => typeof value === 'string');

        throw new Error(
            message || 'Unable to process review.'
        );

    }

    return data;

}


// Get customer review
export function getMyReview(productId, token, signal) {

    return reviewRequest(
        productId,
        token,
        { signal }
    );

}


// Create or update review
export function saveReview(productId, token, values) {

    return reviewRequest(
        productId,
        token,
        {
            method: 'PUT',
            body: JSON.stringify(values)
        }
    );

}


// Delete review
export function deleteReview(productId, token) {

    return reviewRequest(
        productId,
        token,
        {
            method: 'DELETE'
        }
    );

}