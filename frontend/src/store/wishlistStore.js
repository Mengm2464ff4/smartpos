import { create } from 'zustand';

import { useShop } from './shopStore';

import {
    getWishlist,
    addWishlistItem,
    removeWishlistItem
} from '../services/shopService';


let version = 0;


export const useWishlist = create((set, get) => ({

    token: null,

    items: [],

    status: 'idle',

    error: '',

    pending: {},


    // Load customer wishlist
    loadWishlist: async (token) => {

        const current = get();

        if (
            current.token === token &&
            ['loading', 'ready'].includes(current.status)
        ) {
            return;
        }

        const requestVersion = ++version;

        set({
            token,
            items: [],
            pending: {},
            error: '',
            status: token ? 'loading' : 'idle'
        });

        if (!token) return;

        try {

            const items = await getWishlist(token);

            if (
                version !== requestVersion ||
                useShop.getState().token !== token
            ) return;

            set({
                items,
                status: 'ready'
            });

        } catch (error) {

            if (
                version !== requestVersion ||
                useShop.getState().token !== token
            ) return;

            set({
                status: 'error',
                error: error.message
            });

        }

    },


    // Add or remove favorite
    toggleWishlist: async (token, productId) => {

        productId = Number(productId);

        const current = get();

        if (
            !token ||
            current.token !== token ||
            current.status !== 'ready' ||
            current.pending[productId]
        ) {
            return null;
        }

        const requestVersion = version;

        const isSaved = current.items.some(
            item => item.product.id === productId
        );

        const isCurrentSession = () =>
            version === requestVersion &&
            useShop.getState().token === token;


        set(state => ({
            pending: {
                ...state.pending,
                [productId]: true
            }
        }));


        try {

            if (isSaved) {

                await removeWishlistItem(token, productId);

                if (!isCurrentSession()) return null;

                set(state => ({
                    items: state.items.filter(
                        item => item.product.id !== productId
                    )
                }));

            } else {

                const item = await addWishlistItem(
                    token,
                    productId
                );

                if (!isCurrentSession()) return null;

                set(state => ({
                    items: [item, ...state.items]
                }));

            }

            return !isSaved;

        } finally {

            if (isCurrentSession()) {

                set(state => ({
                    pending: {
                        ...state.pending,
                        [productId]: false
                    }
                }));

            }

        }

    }

}));