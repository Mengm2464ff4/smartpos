import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    motion,
    useReducedMotion
} from 'framer-motion';

import {
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    ImageOff
} from 'lucide-react';

import useEmblaCarousel from 'embla-carousel-react';

import useStorefront from '../../hooks/useStorefront';
import StorefrontLoading from './StorefrontLoading';
import StorefrontError from './StorefrontError';

const buttonClass = `
    flex h-11 w-11 items-center justify-center
    rounded-full border border-neutral-300
    transition-colors hover:bg-black hover:text-white
    disabled:cursor-not-allowed disabled:opacity-30
`;


export default function ProductCarousel({
    loadProducts,
    eyebrow: defaultEyebrow,
    title: defaultTitle,
    description: defaultDescription,
    badge: defaultBadge,
    featuredContent
}) {

    const {
        data,
        loading,
        error,
        retry
    } = useStorefront(loadProducts);


    const products = Array.isArray(data)
        ? data
        : data?.products ?? [];


    const sectionContent =
        data?.mode === 'featured' && featuredContent

            ? featuredContent

            : {

                eyebrow: defaultEyebrow,

                title: defaultTitle,

                description: defaultDescription,

                badge: defaultBadge

            };


    const {
        eyebrow,
        title,
        description,
        badge
    } = sectionContent;

    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const reducedMotion = useReducedMotion();

    const [emblaRef, emblaApi] = useEmblaCarousel({
        align: 'start',
        loop: false,
        slidesToScroll: 1,
        duration: 35
    });


    // Update carousel controls

    useEffect(() => {

        if (!emblaApi) return;

        function updateControls() {

            setCanPrev(emblaApi.canScrollPrev());
            setCanNext(emblaApi.canScrollNext());

        }

        updateControls();

        emblaApi.on('select', updateControls);
        emblaApi.on('reInit', updateControls);

        return () => {

            emblaApi.off('select', updateControls);
            emblaApi.off('reInit', updateControls);

        };

    }, [emblaApi]);


    // Loading state

    if (loading) {
        return <StorefrontLoading />;
    }


    // Error state
  // Error state

    if (error) {

    return (

        <StorefrontError
            error={error}
            onRetry={retry}
        />

     );
    }


    // Empty state

    if (!products?.length) {
    return (
        <section className="w-full space-y-6 py-12">

            <h2 className="text-3xl font-medium md:text-5xl">
                {title}
            </h2>

            <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 py-16 text-center">

                <p className="text-neutral-500">
                    Products will appear here soon.
                </p>

            </div>

        </section>
    );
}


    return (

        <section
            aria-label={title}
            className="w-full space-y-8 py-12"
        >

            {/* Section Header */}

            <div className="flex items-end justify-between gap-4">

                <motion.div
                    initial={
                        reducedMotion
                            ? false
                            : { opacity: 0, y: 20 }
                    }
                    whileInView={{
                        opacity: 1,
                        y: 0
                    }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="space-y-3"
                >

                    {eyebrow && (
                        <p className="text-xs tracking-[0.3em] text-neutral-500">
                            {eyebrow}
                        </p>
                    )}

                    <h2 className="text-3xl font-medium md:text-5xl">
                        {title}
                    </h2>

                    {description && (
                        <p className="hidden text-neutral-500 sm:block">
                            {description}
                        </p>
                    )}

                </motion.div>


                {/* Carousel Controls */}

                <div className="flex shrink-0 gap-2">

                    <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() =>
                            emblaApi?.scrollPrev(
                                Boolean(reducedMotion)
                            )
                        }
                        disabled={!canPrev}
                        aria-label="Previous products"
                        className={buttonClass}
                    >
                        <ChevronLeft size={22} />
                    </motion.button>

                    <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() =>
                            emblaApi?.scrollNext(
                                Boolean(reducedMotion)
                            )
                        }
                        disabled={!canNext}
                        aria-label="Next products"
                        className={buttonClass}
                    >
                        <ChevronRight size={22} />
                    </motion.button>

                </div>

            </div>


            {/* Products Carousel */}

            <div
                ref={emblaRef}
                className="overflow-hidden"
            >

                <div className="-ml-4 flex cursor-grab active:cursor-grabbing [touch-action:pan-y_pinch-zoom]">

                    {products.map(product => (

                        <div
                            key={product.id}
                            className="min-w-0 shrink-0 grow-0 basis-1/2 pl-4 md:basis-1/3 lg:basis-1/4"
                        >

                            <Link
                                to={`/shop/products/${product.id}`}
                                className="group block"
                            >

                                {/* Product Image */}

                                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-100">

                                    {product.image ? (

                                        <motion.img
                                            src={product.image}
                                            alt={product.name}
                                            loading="lazy"
                                            draggable={false}
                                            whileHover={
                                                reducedMotion
                                                    ? undefined
                                                    : { scale: 1.06 }
                                            }
                                            transition={{
                                                duration: 0.5
                                            }}
                                            className="h-full w-full object-cover"
                                        />

                                    ) : (

                                        <div className="flex h-full items-center justify-center text-neutral-400">
                                            <ImageOff size={32} />
                                        </div>

                                    )}


                                    {/* Product Badge */}

                                    {badge && (

                                        <span className="absolute left-3 top-3 bg-black px-3 py-1.5 text-[10px] tracking-widest text-white">
                                            {badge}
                                        </span>

                                    )}


                                    {/* View Product */}

                                    <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white transition-colors group-hover:bg-black group-hover:text-white">

                                        <ArrowUpRight size={18} />

                                    </span>

                                </div>


                                {/* Product Information */}

                                <div className="space-y-2 py-4">

                                    <p className="text-xs uppercase tracking-wider text-neutral-500">
                                        {product.category_name}
                                    </p>

                                    <h3 className="font-medium transition-colors group-hover:text-neutral-500">
                                        {product.name}
                                    </h3>

                                    <p className="text-sm font-semibold">
                                        ${Number(
                                            product.min_price ??
                                            product.selling_price
                                        ).toFixed(2)}
                                    </p>

                                </div>

                            </Link>

                        </div>

                    ))}

                </div>

            </div>


            {/* View All Button */}

            <div className="flex justify-center pt-4">

                <motion.div
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                >

                    <Link
                        to="/shop"
                        className="flex items-center gap-5 border border-black px-8 py-4 text-sm font-medium transition-colors hover:bg-black hover:text-white"
                    >

                        View All Products

                        <ArrowUpRight size={18} />

                    </Link>

                </motion.div>

            </div>

        </section>

    );
}