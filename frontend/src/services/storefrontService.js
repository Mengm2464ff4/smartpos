import { publicApi } from './api';

export async function getHeroBanners(signal) {
    const { data } = await publicApi.get('shop/banners/', {
        signal
    });

    return data;
}

export async function getFashionCollections(signal) {

    const { data } = await publicApi.get(
        'shop/product-collections/',
        { signal }
    );

    return data;
}

export async function getNewArrivals() {
    const response = await fetch(
        'http://127.0.0.1:8000/api/v1/shop/catalog/?ordering=-created_at&page=1'
    );

    if (!response.ok) {
        throw new Error('Failed to load new arrivals.');
    }

    const data = await response.json();

    return (data.results || data).slice(0, 8);
}

export async function getPromotionBanners() {

    const response = await fetch(
        'http://127.0.0.1:8000/api/v1/shop/promotions/'
    );

    if (!response.ok) {
        throw new Error('Failed to load promotion.');
    }

    return response.json();
}

export async function getBestSellers() {

    const response = await fetch(
        'http://127.0.0.1:8000/api/v1/shop/best-sellers/'
    );

    if (!response.ok) {
        throw new Error('Failed to load best sellers.');
    }

    return response.json();
}