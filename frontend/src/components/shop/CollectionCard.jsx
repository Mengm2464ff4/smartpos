import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ImageOff } from 'lucide-react';

export default function CollectionCard({ item, index = 0 }) {

    const reducedMotion = useReducedMotion();

    return (
        <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
                duration: reducedMotion ? 0 : 0.5,
                delay: reducedMotion ? 0 : Math.min(index * 0.1, 0.4)
            }}
            className="group"
        >

            <Link
                to={item.path}
                className="relative block h-[360px] overflow-hidden rounded-lg bg-neutral-200 sm:h-[400px] xl:h-[480px]"
            >

                {/* Product photograph */}
                {item.image ? (
                    <img
                        src={item.image}
                        alt={`${item.name} collection`}
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-110"
                    />
                ) : (
                    <div className="grid h-full place-items-center text-neutral-400">
                        <ImageOff size={40} />
                    </div>
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                {/* Collection content */}
                <div className="absolute inset-x-0 bottom-0 space-y-3 p-6 text-white">

                    <p className="text-xs tracking-[0.25em] text-white/80">
                        {item.label} COLLECTION
                    </p>

                    <h3 className="text-3xl font-medium md:text-4xl">
                        {item.name}
                    </h3>

                    <p className="text-sm text-white/80">
                        {item.description}
                    </p>

                    <div className="flex items-center justify-between pt-3">

                        <span className="text-sm font-medium underline underline-offset-4">
                            Shop Collection
                        </span>

                        <span className="grid h-11 w-11 place-items-center rounded-full border border-white/60 transition-colors group-hover:bg-white group-hover:text-black">
                            <ArrowUpRight size={22} />
                        </span>

                    </div>

                </div>

            </Link>

        </motion.article>
    );
}