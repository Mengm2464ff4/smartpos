import { useState } from 'react';

import { motion } from 'framer-motion';

import {
    Send,
    LoaderCircle
} from 'lucide-react';

import StarRating from './StarRating';


const fieldClass = `
    w-full rounded-md border border-neutral-300
    bg-white px-4 py-3 text-sm outline-none
    transition-colors focus:border-black
`;


export default function ReviewForm({
    review,
    busy,
    onSave
}) {

    const [rating, setRating] = useState(
        review?.rating || 5
    );

    const [title, setTitle] = useState(
        review?.title || ''
    );

    const [comment, setComment] = useState(
        review?.comment || ''
    );


    function handleSubmit(event) {

        event.preventDefault();

        if (busy) return;

        onSave({

            rating,

            title: title.trim(),

            comment: comment.trim()

        });

    }


    return (

        <motion.form
            initial={{ opacity: 0, y: 10 }}

            animate={{ opacity: 1, y: 0 }}

            onSubmit={handleSubmit}

            className="space-y-5 rounded-xl border border-neutral-200 p-6"
        >

            <h3 className="text-xl font-semibold">

                {review ? 'Edit your review' : 'Write a review'}

            </h3>


            {/* Rating selector */}

            <div className="space-y-2">

                <p className="text-sm font-medium">

                    Your rating

                </p>

                <StarRating
                    value={rating}
                    onChange={setRating}
                    disabled={busy}
                    size={30}
                />

            </div>


            {/* Review title */}

            <div className="space-y-2">

                <label
                    htmlFor="review-title"
                    className="text-sm font-medium"
                >

                    Review title (optional)

                </label>

                <input
                    id="review-title"

                    value={title}

                    onChange={event =>
                        setTitle(event.target.value)
                    }

                    maxLength={120}

                    placeholder="Summarize your experience"

                    className={fieldClass}
                />

            </div>


            {/* Review comment */}

            <div className="space-y-2">

                <label
                    htmlFor="review-comment"
                    className="text-sm font-medium"
                >

                    Your review

                </label>

                <textarea
                    id="review-comment"

                    value={comment}

                    onChange={event =>
                        setComment(event.target.value)
                    }

                    rows={5}

                    minLength={3}

                    maxLength={1000}

                    placeholder="Tell us about the product, quality and fit..."

                    required

                    className={`${fieldClass} resize-y`}
                />

                <p className="text-right text-xs text-neutral-400">

                    {comment.length}/1000

                </p>

            </div>


            {/* Submit button */}

            <motion.button
                type="submit"

                whileTap={{ scale: 0.98 }}

                disabled={
                    busy ||
                    comment.trim().length < 3
                }

                className="
                    flex w-full items-center justify-center
                    gap-3 bg-black px-6 py-4
                    text-sm font-medium text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
            >

                {busy ? (

                    <LoaderCircle
                        size={18}
                        className="animate-spin"
                    />

                ) : (

                    <Send size={18} />

                )}

                {busy
                    ? 'Please wait...'
                    : review
                        ? 'Update Review'
                        : 'Submit Review'}

            </motion.button>

        </motion.form>

    );

}