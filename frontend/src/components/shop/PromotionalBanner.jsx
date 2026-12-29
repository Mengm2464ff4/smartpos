import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

import useStorefront from '../../hooks/useStorefront';

import {
    getPromotionBanners
} from '../../services/storefrontService';
import StorefrontError from './StorefrontError';

export default function PromotionalBanner() {

    const { data, loading, error, retry } = useStorefront(
        getPromotionBanners
    );

    const reducedMotion = useReducedMotion();

    const banner = data?.[0];

    if (loading) return null;


// Error state
    if (error) {

    return (

        <StorefrontError
            error={error}
            onRetry={retry}
        />

        );
    }
    // No active promotion
    if (!banner) return null;


    return (

        <section className="w-full overflow-hidden rounded-xl bg-[#e9e1d5]">

            <div className="grid md:grid-cols-2">

                {/* Promotional Content */}

                <motion.div
                    initial={reducedMotion ? false : {
                        opacity: 0,
                        x: -30
                    }}
                    whileInView={{
                        opacity: 1,
                        x: 0
                    }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8 }}
                    className="flex flex-col items-start justify-center gap-6 p-8 md:p-12 lg:p-20"
                >

                    <h2 className="font-serif text-4xl leading-tight text-neutral-900 md:text-5xl lg:text-6xl">

                        {banner.title}

                    </h2>

                    <p className="max-w-md leading-relaxed text-neutral-600">

                        {banner.description}

                    </p>

                    <motion.div
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.97 }}
                    >

                        <Link
                            to={banner.path}
                            className="flex items-center gap-6 bg-black px-8 py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
                        >

                            {banner.button_text}

                            <ArrowUpRight size={18} />

                        </Link>

                    </motion.div>

                </motion.div>


                {/* Promotional Image */}

                <div className="group min-h-[300px] overflow-hidden md:min-h-[450px]">

                    <img
                        src={banner.image}
                        alt={banner.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
                    />

                </div>

            </div>

        </section>

    );
}