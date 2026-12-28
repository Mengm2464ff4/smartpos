import { Link, Navigate } from 'react-router-dom';

import {
    motion,
    AnimatePresence
} from 'framer-motion';

import {
    Heart,
    ArrowRight,
    LoaderCircle,
    RefreshCw
} from 'lucide-react';

import { useShop } from '../../store/shopStore';

import { useWishlist } from '../../store/wishlistStore';

import WishlistCard from '../../components/shop/WishlistCard';


export default function Wishlist() {

    const token = useShop(state => state.token);

    const {
        items,
        status,
        error,
        token: wishlistToken,
        loadWishlist
    } = useWishlist();


    if (!token) {

        return <Navigate to="/shop/login" replace />;

    }


    if (
        wishlistToken !== token ||
        status === 'loading' ||
        status === 'idle'
    ) {

        return (

            <div className="flex min-h-[400px] items-center justify-center gap-3">

                <LoaderCircle
                    size={25}
                    className="animate-spin"
                />

                Loading your wishlist...

            </div>

        );

    }


    if (status === 'error') {

        return (

            <div className="space-y-5 py-24 text-center">

                <h2 className="text-2xl font-semibold">

                    Unable to load your wishlist

                </h2>

                <p className="text-neutral-500">

                    {error}

                </p>

                <button
                    type="button"

                    onClick={() => loadWishlist(token)}

                    className="mx-auto flex items-center gap-3 bg-black px-6 py-3 text-white"
                >

                    <RefreshCw size={18} />

                    Try again

                </button>

            </div>

        );

    }


    return (

        <motion.section
            initial={{ opacity: 0 }}

            animate={{ opacity: 1 }}

            transition={{ duration: 0.5 }}

            className="mx-auto min-h-[65vh] w-full max-w-[1600px] px-4 py-10 md:px-8 md:py-16"
        >

            {/* Breadcrumb */}

            <div className="mb-8 flex items-center gap-3 text-sm text-neutral-500">

                <Link
                    to="/"
                    className="hover:text-black"
                >

                    Home

                </Link>

                <span>/</span>

                <span className="text-black">

                    My Wishlist

                </span>

            </div>


            {/* Page header */}

            <div className="flex items-center justify-between border-b pb-8">

                <div className="space-y-3">

                    <h1 className="text-4xl font-medium tracking-tight md:text-5xl">

                        My Wishlist

                    </h1>

                    <p className="text-neutral-500">

                        Keep your favorite styles in one place.

                    </p>

                </div>

                <Heart size={38} strokeWidth={1.3} />

            </div>


            {/* Empty wishlist */}

            {items.length === 0 ? (

                <motion.div
                    initial={{ opacity: 0, y: 15 }}

                    animate={{ opacity: 1, y: 0 }}

                    className="flex flex-col items-center gap-5 py-24 text-center"
                >

                    <div className="grid h-24 w-24 place-items-center rounded-full bg-neutral-100">

                        <Heart
                            size={40}
                            strokeWidth={1.3}
                        />

                    </div>

                    <h2 className="text-2xl font-medium">

                        Your wishlist is empty

                    </h2>

                    <p className="max-w-sm text-neutral-500">

                        Explore our collections and save
                        the styles you love.

                    </p>

                    <Link
                        to="/shop"

                        className="flex items-center gap-5 bg-black px-8 py-4 text-sm text-white"
                    >

                        Discover Products

                        <ArrowRight size={18} />

                    </Link>

                </motion.div>

            ) : (

                <>

                    <p className="py-6 text-sm text-neutral-500">

                        {items.length} saved {items.length === 1 ? 'product' : 'products'}

                    </p>

                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">

                        <AnimatePresence>

                            {items.map(item => (

                                <WishlistCard
                                    key={item.id}
                                    item={item}
                                />

                            ))}

                        </AnimatePresence>

                    </div>

                </>

            )}

        </motion.section>

    );

}