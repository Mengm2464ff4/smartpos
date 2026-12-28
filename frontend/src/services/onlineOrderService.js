import api from './api';


const ORDER_URL = 'shop/staff/orders/';


// Get online orders
export async function getOnlineOrders(params = {}, signal) {

    const { data } = await api.get(
        ORDER_URL,
        { params, signal }
    );

    return data;

}


// Get order statistics
export async function getOrderSummary(signal) {

    const { data } = await api.get(
        `${ORDER_URL}summary/`,
        { signal }
    );

    return data;

}


// Get individual order
export async function getStaffOrder(orderId, signal) {

    const { data } = await api.get(
        `${ORDER_URL}${orderId}/`,
        { signal }
    );

    return data;

}


// Update order status
export async function updateStaffOrderStatus(orderId, status) {

    const { data } = await api.post(
        `${ORDER_URL}${orderId}/status/`,
        { status }
    );

    return data;

}