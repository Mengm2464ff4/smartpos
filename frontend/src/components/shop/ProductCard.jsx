import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ImageOff, ArrowUpRight } from 'lucide-react';

import { money } from '../../utils/format';

export default function ProductCard({ product }) {

    const reducedMotion = useReducedMotion();

    const price =
        product.catalog_price ?? product.selling_price;

    const hasPriceRange =
        Number(product.catalog_max_price ?? price) >
        Number(price);

    return (
        <motion.article
            initial={reducedMotion ? false : {
                opacity: 0,
                y: 15
            }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: reducedMotion ? 0 : 0.4
            }}
            className="group min-w-0"
        >

            <Link
                to={`/shop/products/${product.id}`}
                className="block"
            >

                {/* Product photograph */}
                <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">

                    {product.image ? (
                        <img
                            src={product.image}
                            alt={product.style_name || product.name}
                            loading="lazy"
                            draggable={false}
                            className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
                        />
                    ) : (
                        <div className="grid h-full place-items-center text-neutral-400">
                            <ImageOff size={40} />
                        </div>
                    )}

                    {/* View product overlay */}
                    <div className="absolute inset-x-3 bottom-3 flex items-center justify-between bg-white/95 px-4 py-3 text-sm md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:group-focus-within:opacity-100">

                        View Product

                        <ArrowUpRight size={18} />

                    </div>

                </div>

                {/* Product information */}
                <div className="space-y-2 py-4">

                    <p className="text-[10px] uppercase tracking-widest text-neutral-500">
                        {product.brand_name || product.category_name}
                    </p>

                    <h3 className="text-base font-medium leading-relaxed">
                        {product.style_name || product.name}
                    </h3>

                    <p className="text-sm font-semibold">
                        {hasPriceRange ? 'From ' : ''}
                        {money(price)}
                    </p>

                </div>

            </Link>

        </motion.article>
    );
}