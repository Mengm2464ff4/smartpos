import { Star } from 'lucide-react';

import { motion } from 'framer-motion';


export default function StarRating({
    value = 0,
    onChange,
    disabled = false,
    size = 20
}) {

    return (

        <div
            className="flex items-center gap-1"
            aria-label={`Rating: ${value} out of 5`}
        >

            {[1, 2, 3, 4, 5].map(star => {

                const active = star <= Math.round(value);

                const icon = (

                    <Star
                        size={size}

                        fill={active ? 'currentColor' : 'none'}

                        className={
                            active
                                ? 'text-amber-400'
                                : 'text-neutral-300'
                        }
                    />

                );

                return onChange ? (

                    <motion.button
                        key={star}

                        type="button"

                        whileHover={{ scale: 1.15 }}

                        whileTap={{ scale: 0.85 }}

                        disabled={disabled}

                        onClick={() => onChange(star)}

                        aria-label={`Rate ${star} out of 5`}

                        aria-pressed={value === star}

                        className="p-1 disabled:opacity-50"
                    >

                        {icon}

                    </motion.button>

                ) : (

                    <span key={star}>

                        {icon}

                    </span>

                );

            })}

        </div>

    );

}