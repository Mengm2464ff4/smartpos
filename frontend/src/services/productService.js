import { publicApi } from './api';

export async function getProductDetails(id, signal) {
    const { data } = await publicApi.get(
        `shop/products/${id}/`,
        { signal }
    );

    return data;
}

export async function getStyleVariants(style, signal) {
    const products = [];
    let page = 1;

    while (true) {
        const { data } = await publicApi.get('shop/products/', {
            params: { style, page },
            signal
        });

        products.push(...data.results);

        if (!data.next) break;

        page++;
    }

    return products;
}