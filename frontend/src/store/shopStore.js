import { create } from 'zustand';

import {
    persist,
    createJSONStorage
} from 'zustand/middleware';


// Customer authentication
export const useShop = create(
    persist(
        (set) => ({

            token: null,

            account: null,

            setSession: (token, account) => {
                set({ token, account });
            },

            clear: () => {
                set({
                    token: null,
                    account: null
                });
            }

        }),
        {
            name: 'smartpos.shop.session.v1',

            storage: createJSONStorage(
                () => sessionStorage
            )
        }
    )
);


// Customer shopping cart
export const useShopCart = create(
    persist(
        (set) => ({

            items: [],

            add: (product) => set((state) => {

                const existing = state.items.find(
                    (item) => item.id === product.id
                );

                if (existing) {

                    return {
                        items: state.items.map((item) =>
                            item.id === product.id
                                ? {
                                    ...item,
                                    quantity: Math.min(
                                        100,
                                        item.quantity + 1
                                    )
                                }
                                : item
                        )
                    };

                }

                return {
                    items: [
                        ...state.items,
                        {
                            ...product,
                            quantity: 1
                        }
                    ]
                };

            }),

            quantity: (id, quantity) => set((state) => ({

                items: state.items.map((item) =>
                    item.id === id
                        ? {
                            ...item,
                            quantity: Math.min(
                                100,
                                Math.max(1, Math.floor(Number(quantity)) || 1)
                            )
                        }
                        : item
                )

            })),

            remove: (id) => set((state) => ({

                items: state.items.filter(
                    (item) => item.id !== id
                )

            })),

            clear: () => set({
                items: []
            })

        }),
        {
            name: 'smartpos.shop.cart.v1',

            storage: createJSONStorage(
                () => sessionStorage
            )
        }
    )
);