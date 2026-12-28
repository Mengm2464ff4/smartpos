const SHOP_URL = (
    import.meta.env.VITE_SHOP_AUTH_URL ||
    'http://127.0.0.1:8000/api/v1/shop/auth'
).replace(/\/auth\/?$/, '');


// Get customer order details
export async function getOrderDetails(
    orderId,
    token,
    signal
) {

    const response = await fetch(
        `${SHOP_URL}/orders/${orderId}/`,
        {
            signal,

            headers: {
                Authorization: `Shop ${token}`,
                Accept: 'application/json'
            }
        }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {

        throw new Error(
            data?.detail ||
            'Unable to load order details.'
        );

    }

    return data;

}