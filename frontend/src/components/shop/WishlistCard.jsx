import { Link } from 'react-router-dom';

import { motion } from 'framer-motion';

import {
    ImageOff,
    ArrowUpRight
} from 'lucide-react';

import WishlistButton from './WishlistButton';


export default function WishlistCard({ item }) {

    const product = item.product;

    return (

        <motion.article
            layout

            initial={{ opacity: 0, y: 15 }}

            animate={{ opacity: 1, y: 0 }}

            exit={{ opacity: 0, scale: 0.95 }}

            className="relative group"
        >

            {/* Product image */}

            <Link
                to={`/shop/products/${product.id}`}

                className="
                    relative block aspect-[3/4]
                    overflow-hidden rounded-xl
                    bg-neutral-100
                "
            >

                {product.image ? (

                    <img
                        src={product.image}

                        alt={product.name}

                        loading="lazy"

                        className="
                            h-full w-full object-cover
                            transition-transform duration-700
                            group-hover:scale-105
                        "
                    />

                ) : (

                    <div className="grid h-full place-items-center text-neutral-400">

                        <ImageOff size={38} />

                    </div>

                )}

                {!product.available && (

                    <span className="absolute left-3 top-3 bg-white px-3 py-2 text-xs">

                        Sold out

                    </span>

                )}

            </Link>


            {/* Favorite button */}

            <WishlistButton
                productId={product.id}

                className="absolute right-3 top-3 z-10"
            />


            {/* Product information */}

            <div className="space-y-2 py-4">

                <p className="text-xs uppercase tracking-widest text-neutral-500">

                    {product.category_name}

                </p>

                <Link
                    to={`/shop/products/${product.id}`}

                    className="block font-medium hover:underline"
                >

                    {product.name}

                </Link>

                <p className="text-xs text-neutral-500">

                    {[product.color, product.size]
                        .filter(Boolean)
                        .join(' / ')}

                </p>

                <div className="flex items-center justify-between">

                    <span className="font-semibold">

                        ${Number(product.selling_price).toFixed(2)}

                    </span>

                    <Link
                        to={`/shop/products/${product.id}`}

                        aria-label={`View ${product.name}`}

                        className="
                            grid h-9 w-9 place-items-center
                            rounded-full border
                            transition-colors
                            hover:bg-black hover:text-white
                        "
                    >

                        <ArrowUpRight size={18} />

                    </Link>

                </div>

            </div>

        </motion.article>

    );

}