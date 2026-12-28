import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from 'vitest';

import { publicApi } from './api';

import {
    getBestSellersSection
} from './storefrontService';


vi.mock('./api', () => ({

    publicApi: {
        get: vi.fn()
    }

}));


describe('Best Sellers fallback', () => {

    beforeEach(() => {
        vi.resetAllMocks();
    });


    it('shows actual best sellers when sales exist', async () => {

        const products = [
            { id: 1, name: 'T-Shirt' }
        ];

        publicApi.get.mockResolvedValueOnce({
            data: products
        });

        const result = await getBestSellersSection();

        expect(result.mode).toBe('best-sellers');

        expect(result.products).toEqual(products);

        expect(publicApi.get).toHaveBeenCalledTimes(1);

    });


    it('shows featured products when no sales exist', async () => {

        const featured = {
            id: 2,
            name: 'Handbag',
            available: true,
            image: 'https://example.com/bag.jpg'
        };

        publicApi.get
            .mockResolvedValueOnce({
                data: []
            })
            .mockResolvedValueOnce({
                data: {
                    results: [
                        featured,
                        {
                            id: 3,
                            available: false,
                            image: 'https://example.com/shoes.jpg'
                        }
                    ],
                    next: null
                }
            });

        const result = await getBestSellersSection();

        expect(result.mode).toBe('featured');

        expect(result.products).toEqual([featured]);

    });


    it('does not hide API failures with fallback products', async () => {

        publicApi.get.mockRejectedValueOnce(
            new Error('API unavailable')
        );

        await expect(
            getBestSellersSection()
        ).rejects.toThrow('API unavailable');

        expect(publicApi.get).toHaveBeenCalledTimes(1);

    });

});