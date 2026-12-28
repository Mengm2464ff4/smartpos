import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageOff, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ProductGallery({ product }) {
    const [active, setActive] = useState(0);

    const images = [...new Set([
        product.image,
        ...(product.gallery || []).map(item => item.image)
    ].filter(Boolean))];

    function changeImage(step) {
        setActive(current =>
            (current + step + images.length) % images.length
        );
    }

    if (!images.length) {
        return (
            <div className="grid aspect-[4/5] place-items-center bg-neutral-200 text-neutral-400">
                <ImageOff size={48} />
            </div>
        );
    }

    const currentImage = images[active] || images[0];

    return (
        <div className="min-w-0 space-y-4">

            {/* Main image */}
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-neutral-100">

                <AnimatePresence>
                    <motion.img
                        key={currentImage}
                        src={currentImage}
                        alt={product.name}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        whileHover={{ scale: 1.06 }}
                        transition={{ duration: 0.6 }}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                </AnimatePresence>

                {images.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => changeImage(-1)}
                            aria-label="Previous image"
                            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-3 shadow-md"
                        >
                            <ChevronLeft size={22} />
                        </button>

                        <button
                            type="button"
                            onClick={() => changeImage(1)}
                            aria-label="Next image"
                            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-3 shadow-md"
                        >
                            <ChevronRight size={22} />
                        </button>
                    </>
                )}

                <span className="absolute bottom-4 right-4 rounded-full bg-white/90 px-4 py-2 text-xs">
                    {Math.min(active + 1, images.length)} / {images.length}
                </span>

            </div>

            {/* Image thumbnails */}
            <div className="flex gap-3 overflow-x-auto pb-2">
                {images.map((image, index) => (
                    <button
                        type="button"
                        key={image}
                        onClick={() => setActive(index)}
                        aria-label={`View image ${index + 1}`}
                        aria-pressed={currentImage === image}
                        className={`h-24 w-20 shrink-0 overflow-hidden rounded-md border-2 ${
                            currentImage === image
                                ? 'border-black'
                                : 'border-transparent'
                        }`}
                    >
                        <img
                            src={image}
                            alt={`${product.name} - view ${index + 1}`}
                            className="h-full w-full object-cover"
                        />
                    </button>
                ))}
            </div>

        </div>
    );
}