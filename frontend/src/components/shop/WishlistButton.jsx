import { Heart } from 'lucide-react';

import { motion } from 'framer-motion';

import { useNavigate } from 'react-router-dom';

import toast from 'react-hot-toast';

import { useShop } from '../../store/shopStore';

import { useWishlist } from '../../store/wishlistStore';


export default function WishlistButton({
    productId,
    className = ''
}) {

    const navigate = useNavigate();

    const token = useShop(state => state.token);

    const saved = useWishlist(state =>
        state.token === token &&
        state.items.some(
            item => item.product.id === Number(productId)
        )
    );

    const busy = useWishlist(state =>
        state.token === token &&
        Boolean(state.pending[productId])
    );

    const status = useWishlist(state =>
        state.token === token
            ? state.status
            : 'loading'
    );

    const toggleWishlist = useWishlist(
        state => state.toggleWishlist
    );

    const loadWishlist = useWishlist(
        state => state.loadWishlist
    );


    async function handleClick(event) {

        event.preventDefault();

        event.stopPropagation();

        if (!token) {

            toast.error('Please sign in to save products.');

            navigate('/shop/login');

            return;

        }

        try {

            if (status === 'error') {

                await loadWishlist(token);

            }

            const result = await toggleWishlist(
                token,
                productId
            );

            if (result === true) {

                toast.success('Added to your wishlist');

            } else if (result === false) {

                toast.success('Removed from wishlist');

            } else if (
                useWishlist.getState().status === 'error'
            ) {

                toast.error('Unable to load wishlist');

            }

        } catch (error) {

            toast.error(error.message);

        }

    }


    return (

        <motion.button
            type="button"

            whileHover={{ scale: 1.08 }}

            whileTap={{ scale: 0.85 }}

            onClick={handleClick}

            disabled={
                busy ||
                Boolean(token && status === 'loading') ||
                Boolean(token && status === 'idle')
            }

            aria-label={
                saved
                    ? 'Remove from wishlist'
                    : 'Add to wishlist'
            }

            aria-pressed={saved}

            className={`
                grid h-11 w-11 place-items-center
                rounded-full bg-white shadow-md
                transition-colors
                hover:bg-rose-50
                disabled:cursor-not-allowed
                disabled:opacity-50
                ${className}
            `}
        >

            <Heart
                size={21}

                className={
                    saved
                        ? 'fill-rose-600 text-rose-600'
                        : 'text-neutral-700'
                }
            />

        </motion.button>

    );

}