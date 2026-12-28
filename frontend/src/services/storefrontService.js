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


// Get actual best-selling products
export async function getBestSellers(signal) {

    const { data } = await publicApi.get(
        'shop/best-sellers/',
        { signal }
    );

    return data;

}


// Get featured catalog products
export async function getFeaturedProducts(signal) {

    const products = [];

    let page = 1;

    while (products.length < 8 && page <= 5) {

        const { data } = await publicApi.get(
            'shop/catalog/',
            {
                signal,
                params: {
                    ordering: 'name',
                    page
                }
            }
        );

        const rows = Array.isArray(data)
            ? data
            : data.results;

        if (!Array.isArray(rows)) {
            throw new Error('Invalid catalog response.');
        }

        products.push(
            ...rows.filter(
                product =>
                    product.available &&
                    product.image
            )
        );

        if (!data.next) {
            break;
        }

        page += 1;

    }

    return products.slice(0, 8);

}


// Load best sellers or featured products
export async function getBestSellersSection(signal) {

    const products = await getBestSellers(signal);

    if (!Array.isArray(products)) {
        throw new Error('Invalid best sellers response.');
    }

    if (products.length > 0) {

        return {
            mode: 'best-sellers',
            products
        };

    }

    return {

        mode: 'featured',

        products: await getFeaturedProducts(signal)

    };

}