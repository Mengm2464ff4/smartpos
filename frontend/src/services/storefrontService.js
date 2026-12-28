import { publicApi } from './api';


// Get hero banners
export async function getHeroBanners(signal) {

    const { data } = await publicApi.get(
        'shop/banners/',
        { signal }
    );

    return data;

}


// Get fashion collections
export async function getFashionCollections(signal) {

    const { data } = await publicApi.get(
        'shop/product-collections/',
        { signal }
    );

    return data;

}


// Get new arrivals
export async function getNewArrivals() {

    const { data } = await publicApi.get(
        'shop/catalog/',
        {
            params: {
                ordering: '-created_at',
                page: 1
            }
        }
    );

    return (data.results || data).slice(0, 8);

}


// Get promotion banners
export async function getPromotionBanners() {

    const { data } = await publicApi.get(
        'shop/promotions/'
    );

    return data;

}


// Get best-selling products
export async function getBestSellers() {

    const { data } = await publicApi.get(
        'shop/best-sellers/'
    );

    return data;

}