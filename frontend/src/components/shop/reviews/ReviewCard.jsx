import { motion } from 'framer-motion';

import { BadgeCheck } from 'lucide-react';

import StarRating from './StarRating';


export default function ReviewCard({ review }) {

    const name = review.customer_name || 'Customer';

    const date = new Date(
        review.created_at
    ).toLocaleDateString();


    return (

        <motion.article
            initial={{ opacity: 0, y: 10 }}

            animate={{ opacity: 1, y: 0 }}

            className="space-y-4 border-b border-neutral-200 py-6"
        >

            {/* Customer information */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="flex items-center gap-3">

                    <div className="grid h-12 w-12 place-items-center rounded-full bg-neutral-100 font-semibold">

                        {name.charAt(0).toUpperCase()}

                    </div>

                    <div>

                        <h4 className="font-medium">

                            {name}

                        </h4>

                        {review.verified_purchase && (

                            <p className="flex items-center gap-1 text-xs text-green-700">

                                <BadgeCheck size={15} />

                                Verified purchase

                            </p>

                        )}

                    </div>

                </div>

                <span className="text-xs text-neutral-500">

                    {date}

                </span>

            </div>


            {/* Review content */}

            <StarRating value={review.rating} />

            {review.title && (

                <h4 className="font-semibold">

                    {review.title}

                </h4>

            )}

            <p className="whitespace-pre-wrap break-words leading-relaxed text-neutral-600">

                {review.comment}

            </p>

        </motion.article>

    );

}