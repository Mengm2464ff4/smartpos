import { motion } from 'framer-motion';

import StarRating from './StarRating';


export default function RatingSummary({ summary }) {

    const average = Number(summary?.average || 0);

    const count = summary?.count || 0;

    const distribution = summary?.distribution || {};


    return (

        <div className="grid gap-8 rounded-xl bg-neutral-50 p-6 md:grid-cols-2 md:p-10">

            {/* Average rating */}

            <div className="flex flex-col items-center justify-center gap-3">

                <h3 className="text-5xl font-semibold">

                    {average.toFixed(1)}

                    <span className="text-xl font-normal text-neutral-400">
                        / 5
                    </span>

                </h3>

                <StarRating
                    value={average}
                    size={25}
                />

                <p className="text-sm text-neutral-500">

                    Based on {count} {count === 1 ? 'review' : 'reviews'}

                </p>

            </div>


            {/* Rating distribution */}

            <div className="space-y-4">

                {[5, 4, 3, 2, 1].map(star => {

                    const total = distribution[star] || 0;

                    const percent = count
                        ? Math.round(total / count * 100)
                        : 0;

                    return (

                        <div
                            key={star}
                            className="flex items-center gap-4"
                        >

                            <span className="w-10 text-sm">

                                {star} ★

                            </span>

                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">

                                <motion.div
                                    initial={{ width: 0 }}

                                    animate={{
                                        width: `${percent}%`
                                    }}

                                    transition={{
                                        duration: 0.65
                                    }}

                                    className="h-full rounded-full bg-amber-400"
                                />

                            </div>

                            <span className="w-10 text-right text-xs text-neutral-500">

                                {percent}%

                            </span>

                        </div>

                    );

                })}

            </div>

        </div>

    );

}