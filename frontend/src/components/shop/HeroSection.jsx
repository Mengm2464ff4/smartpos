import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from 'framer-motion';

import {
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Pause,
    Play
} from 'lucide-react';

import fallbackSlides from '../../data/heroSlides';
import { getHeroBanners } from '../../services/storefrontService';
import useStorefront from '../../hooks/useStorefront';
import StorefrontLoading from './StorefrontLoading';
import StorefrontError from './StorefrontError';

const SLIDE_DURATION = 9000;

const palettes = {
    BEIGE: 'bg-[#e8dfd3]',
    STONE: 'bg-[#e5e1dc]',
    CREAM: 'bg-[#faf9f6]'
};

function HeroCarousel({ heroSlides }) {

    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [hovered, setHovered] = useState(false);

    const reducedMotion = useReducedMotion();

    const slide = heroSlides[index];


    function changeSlide(step) {

        setIndex(current =>
            (current + step + heroSlides.length)
            % heroSlides.length
        );

    }


useEffect(() => {
    if (
        paused ||
        hovered ||
        reducedMotion ||
        heroSlides.length <= 1
    ) return;

    const timer = setTimeout(() => {
        setIndex(current =>
            (current + 1) % heroSlides.length
        );
    }, SLIDE_DURATION);

    return () => clearTimeout(timer);

}, [index, paused, hovered, reducedMotion, heroSlides.length]);


    const controlClass = `
        grid h-11 w-11 place-items-center
        rounded-full border border-black/20
        transition-colors hover:bg-black hover:text-white
    `;


    return (

        <section
            aria-label="Fashion collections carousel"
            aria-roledescription="carousel"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocusCapture={() => setPaused(true)}
           className={`relative w-full overflow-hidden rounded-xl ${
            palettes[slide.palette] ||
            slide.background ||
            palettes.BEIGE
}`}
        >

            <div className="grid lg:grid-cols-2">

                {/* Animated text */}

                <div className="flex min-h-[380px] items-center px-6 pb-24 pt-12 md:px-12 lg:min-h-[75vh] xl:px-20">

                    <AnimatePresence mode="wait">

                        <motion.div
                            key={slide.id}
                            initial={reducedMotion ? false : { opacity: 0, y: 25 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: reducedMotion ? 0 : 0.65 }}
                            className="space-y-6"
                        >

                            <p className="text-xs font-semibold tracking-[0.25em] text-neutral-600">
                                {slide.tag}
                            </p>

                            <h1 className="text-4xl font-medium leading-tight tracking-tight text-neutral-900 md:text-6xl">

                                {slide.title}

                                <span className="block font-serif italic">
                                    {slide.subtitle}
                                </span>

                            </h1>

                            <p className="max-w-md leading-relaxed text-neutral-600">
                                {slide.description}
                            </p>

                            <motion.div
                                whileHover={reducedMotion ? undefined : { y: -3 }}
                                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                                className="inline-block"
                            >

                                <Link
                                    to={slide.path}
                                    className="flex items-center gap-5 bg-black px-7 py-4 text-sm font-medium text-white"
                                >
                                    {slide.button}
                                    <ArrowUpRight size={19} />
                                </Link>

                            </motion.div>

                        </motion.div>

                    </AnimatePresence>

                </div>


                {/* Real fashion images */}

                <div className="relative min-h-[400px] overflow-hidden lg:min-h-[75vh]">

                    {heroSlides.map((item, i) => (

                        <motion.div
                            key={item.id}
                            initial={false}
                            animate={{ opacity: index === i ? 1 : 0 }}
                            transition={{
                                duration: reducedMotion ? 0 : 1.4,
                                ease: 'easeInOut'
                            }}
                            className="absolute inset-0"
                        >

                            <motion.img
                                src={item.image}
                                alt=""
                                initial={false}
                                animate={{
                                    scale: reducedMotion
                                        ? 1
                                        : index === i ? 1.08 : 1
                                }}
                                transition={{
                                    duration: reducedMotion ? 0 : 9,
                                    ease: 'linear'
                                }}
                                className="h-full w-full object-cover object-center"
                            />

                        </motion.div>

                    ))}

                </div>

            </div>


            {/* Slider controls */}

            <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between gap-3 bg-white/80 p-3 backdrop-blur-md md:left-12 lg:right-auto lg:bg-transparent">

                <button
                    type="button"
                    onClick={() => changeSlide(-1)}
                    aria-label="Previous slide"
                    className={controlClass}
                >
                    <ChevronLeft size={22} />
                </button>

                <button
                    type="button"
                    onClick={() => changeSlide(1)}
                    aria-label="Next slide"
                    className={controlClass}
                >
                    <ChevronRight size={22} />
                </button>

                <div className="flex items-center gap-2 px-2">

                    {heroSlides.map((item, i) => (

                        <motion.button
                            key={item.id}
                            onClick={() => setIndex(i)}
                            animate={{ width: index === i ? 28 : 8 }}
                            transition={{ duration: reducedMotion ? 0 : 0.3 }}
                            aria-label={`Slide ${i + 1}`}
                            aria-current={index === i ? 'true' : undefined}
                            className={`h-2 rounded-full ${
                                index === i ? 'bg-black' : 'bg-black/20'
                            }`}
                        />

                    ))}

                </div>

                {!reducedMotion && (
                    <button
                        type="button"
                        onClick={() => setPaused(!paused)}
                        aria-label={paused ? 'Play slider' : 'Pause slider'}
                        className={controlClass}
                    >
                        {paused ? <Play size={16} /> : <Pause size={16} />}
                    </button>
                )}

            </div>

        </section>

    );
}

export default function HeroSection() {
    const {
        data: banners,
        loading,
        error,
        retry
    } = useStorefront(getHeroBanners);

    if (loading) {
        return <StorefrontLoading />;
    }

    // Preserve fallback banners when the server is unavailable
    if (error) {

        return (

            <div className="space-y-5">

                {fallbackSlides.length > 0 && (

                    <HeroCarousel
                        heroSlides={fallbackSlides}
                    />

                )}

                <StorefrontError
                    error={error}
                    onRetry={retry}
                />

            </div>

        );

    }

    const slides = error || banners.length === 0
        ? fallbackSlides
        : banners;

    if (!slides.length) return null;

    return <HeroCarousel heroSlides={slides} />;
}