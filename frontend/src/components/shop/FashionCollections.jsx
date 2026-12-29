import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import useEmblaCarousel from 'embla-carousel-react';
import StorefrontError from './StorefrontError';

import {
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    MoveHorizontal
} from 'lucide-react';

import CollectionCard from './CollectionCard';
import { getFashionCollections } from '../../services/storefrontService';
import useStorefront from '../../hooks/useStorefront';
import StorefrontLoading from './StorefrontLoading';

const buttonClass = `
    grid h-11 w-11 place-items-center rounded-full
    border border-neutral-300 bg-white text-black
    transition-colors hover:border-black hover:bg-black
    hover:text-white disabled:opacity-30
`;

function CollectionsCarousel({ cards }) {
    const [selected, setSelected] = useState(0);
    const [snaps, setSnaps] = useState([]);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const reducedMotion = useReducedMotion();

    const [emblaRef, emblaApi] = useEmblaCarousel({
        loop: true,
        align: 'start',
        slidesToScroll: 1,
        duration: 40
    });


    // Update carousel controls
    useEffect(() => {
        if (!emblaApi) return;

        function update() {
            setSelected(emblaApi.selectedScrollSnap());
            setSnaps(emblaApi.scrollSnapList());
            setCanPrev(emblaApi.canScrollPrev());
            setCanNext(emblaApi.canScrollNext());
        }

        update();

        emblaApi.on('select', update);
        emblaApi.on('reInit', update);

        return () => {
            emblaApi.off('select', update);
            emblaApi.off('reInit', update);
        };
    }, [emblaApi]);

    return (
        <section
            aria-label="Fashion collections"
            aria-roledescription="carousel"
            className="w-full space-y-8 py-8"
        >

            {/* Section header */}
            <div className="flex items-end justify-between gap-4">

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="space-y-3"
                >
                    <p className="text-xs tracking-[0.3em] text-neutral-500">
                        DISCOVER YOUR STYLE
                    </p>

                    <h2 className="text-3xl font-medium md:text-5xl">
                        Explore our collections
                    </h2>

                    <p className="hidden text-neutral-500 sm:block">
                        Timeless essentials. Modern silhouettes.
                    </p>
                </motion.div>

                {/* Previous and next buttons */}
                <div className="flex shrink-0 gap-2">
                    <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => emblaApi?.scrollPrev(reducedMotion)}
                        disabled={!canPrev}
                        aria-label="Previous collection"
                        className={buttonClass}
                    >
                        <ChevronLeft size={22} />
                    </motion.button>

                    <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => emblaApi?.scrollNext(reducedMotion)}
                        disabled={!canNext}
                        aria-label="Next collection"
                        className={buttonClass}
                    >
                        <ChevronRight size={22} />
                    </motion.button>
                </div>
            </div>

            {/* Draggable carousel */}
            <div
                ref={emblaRef}
                className="overflow-hidden"
            >
                <div className="-ml-4 flex cursor-grab select-none active:cursor-grabbing [touch-action:pan-y_pinch-zoom]">

                    {cards.map((item, index) => (
                        <div
                            key={item.id}
                            className="min-w-0 shrink-0 grow-0 basis-[85%] pl-4 sm:basis-1/2 lg:basis-1/3"
                        >
                            <CollectionCard
                                item={item}
                                index={index}
                            />
                        </div>
                    ))}

                </div>
            </div>

            {/* Carousel pagination */}
            <div className="flex items-center justify-between">

                <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <MoveHorizontal size={16} />
                    <span>Swipe or drag</span>
                </div>

                <div className="flex items-center gap-2">
                    {snaps.map((_, index) => (
                        <button
                            key={index}
                            type="button"
                            onClick={() => emblaApi?.scrollTo(index, reducedMotion)}
                            aria-label={`Go to collection ${index + 1}`}
                            aria-current={selected === index ? 'true' : undefined}
                            className="flex h-8 items-center"
                        >
                            <motion.span
                                animate={{
                                    width: selected === index ? 28 : 8
                                }}
                                transition={{ duration: reducedMotion ? 0 : 0.3 }}
                                className={`h-2 rounded-full ${
                                    selected === index
                                        ? 'bg-black'
                                        : 'bg-neutral-300'
                                }`}
                            />
                        </button>
                    ))}
                </div>

                <span className="hidden text-sm text-neutral-500 sm:block">
                    {String(selected + 1).padStart(2, '0')}
                    {' / '}
                    {String(snaps.length).padStart(2, '0')}
                </span>

            </div>

            {/* Discover all */}
            <div className="flex justify-center">
                <motion.div
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                >
                    <Link
                        to="/shop"
                        className="flex items-center gap-5 bg-black px-8 py-4 text-sm font-medium text-white"
                    >
                        Discover All Collections
                        <ArrowRight size={18} />
                    </Link>
                </motion.div>
            </div>

        </section>
    );
}

export default function FashionCollections() {

    const {
        data: collections,
        loading,
        error,
        retry
    } = useStorefront(getFashionCollections);

    if (loading) {
        return <StorefrontLoading type="collections" />;
    }

    if (error) {

    return (

        <StorefrontError
            error={error}
            onRetry={retry}
        />

       );
    }

    if (!collections.length) return null;

    return (
        <CollectionsCarousel cards={collections} />
    );
}