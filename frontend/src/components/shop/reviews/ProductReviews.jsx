import { useEffect, useState } from 'react';

import {
    MessageSquare,
    Trash2,
    LoaderCircle
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useShop } from '../../../store/shopStore';

import {
    getProductReviews,
    getMyReview,
    saveReview,
    deleteReview
} from '../../../services/reviewService';

import RatingSummary from './RatingSummary';
import ReviewCard from './ReviewCard';
import ReviewForm from './ReviewForm';
import { Link, useLocation } from 'react-router-dom';

export default function ProductReviews({ productId }) {

    const token = useShop(state => state.token);

    const [data, setData] = useState(null);

    const [customerData, setCustomerData] = useState(null);

    const [page, setPage] = useState(1);

    const [revision, setRevision] = useState(0);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [busy, setBusy] = useState(false);


     const { hash } = useLocation();

    useEffect(() => {

    if (hash === '#reviews') {

        document.getElementById('reviews')
            ?.scrollIntoView({
                behavior: 'smooth'
            });

    }

    }, [hash, productId]);

    // Load public reviews

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);
        setError('');

        getProductReviews(
            productId,
            page,
            controller.signal
        )
            .then(result => {

                if (!controller.signal.aborted) {
                    setData(result);
                }

            })
            .catch(() => {

                if (!controller.signal.aborted) {
                    setError('Unable to load reviews.');
                }

            })
            .finally(() => {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            });

        return () => controller.abort();

    }, [productId, page, revision]);


    // Load customer's own review

    useEffect(() => {

        setCustomerData(null);

        if (!token) return;

        const controller = new AbortController();

        getMyReview(
            productId,
            token,
            controller.signal
        )
            .then(result => {

                if (!controller.signal.aborted) {

                    setCustomerData({
                        token,
                        result
                    });

                }

            })
            .catch(error => {

                if (!controller.signal.aborted) {

                    setCustomerData({
                        token,
                        error: error.message
                    });

                }

            });

        return () => controller.abort();

    }, [productId, token, revision]);


    const currentCustomerData =
        customerData?.token === token
            ? customerData
            : null;

    const myReview = currentCustomerData?.result?.review;

    const canReview = Boolean(
        currentCustomerData?.result?.can_review
    );


    function refreshReviews() {

        setPage(1);

        setRevision(value => value + 1);

    }


    // Create or update review

    async function handleSave(values) {

        if (!token || !canReview || busy) return;

        setBusy(true);

        try {

            const result = await saveReview(
                productId,
                token,
                values
            );

            if (useShop.getState().token !== token) return;

            setCustomerData({
                token,
                result
            });

            toast.success(
                myReview
                    ? 'Review updated successfully'
                    : 'Thank you for your review!'
            );

            refreshReviews();

        } catch (error) {

            toast.error(error.message);

        } finally {

            setBusy(false);

        }

    }


    // Delete review

    async function handleDelete() {

        if (!token || !myReview || busy) return;

        if (!window.confirm('Delete your review?')) return;

        setBusy(true);

        try {

            await deleteReview(productId, token);

            if (useShop.getState().token !== token) return;

            setCustomerData({
                token,
                result: {
                    can_review: canReview,
                    review: null
                }
            });

            toast.success('Review deleted');

            refreshReviews();

        } catch (error) {

            toast.error(error.message);

        } finally {

            setBusy(false);

        }

    }


    return (

        <section
            id="reviews"
             className="scroll-mt-32 space-y-8 border-t border-neutral-200 py-12"
     >

            {/* Section heading */}

            <div className="flex items-center gap-3">

                <MessageSquare size={26} />

                <h2 className="text-3xl font-medium md:text-4xl">

                    Customer Reviews

                </h2>

            </div>


            {/* Average ratings */}

            {data && (
                <RatingSummary summary={data.summary} />
            )}


            <div className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">

                {/* Public reviews */}

                <div className="space-y-4">

                    {loading ? (

                        <div className="flex items-center justify-center gap-3 py-16">

                            <LoaderCircle
                                size={22}
                                className="animate-spin"
                            />

                            Loading reviews...

                        </div>

                    ) : error ? (

                        <div className="space-y-3 py-10">

                            <p role="alert">{error}</p>

                            <button
                                type="button"
                                onClick={refreshReviews}
                                className="underline"
                            >

                                Try again

                            </button>

                        </div>

                    ) : !data?.results?.length ? (

                        <div className="space-y-3 py-16 text-center text-neutral-500">

                            <MessageSquare
                                size={38}
                                className="mx-auto"
                            />

                            <p>No reviews yet.</p>

                            <p className="text-sm">

                                Be the first to review this product.

                            </p>

                        </div>

                    ) : (

                        data.results.map(review => (

                            <ReviewCard
                                key={review.id}
                                review={review}
                            />

                        ))

                    )}


                    {/* Pagination */}

                    {data?.count > 10 && !loading && !error && (

                        <div className="flex items-center justify-center gap-4 py-6">

                            <button
                                type="button"
                                disabled={!data.previous}
                                onClick={() => setPage(p => p - 1)}
                                className="border px-4 py-2 text-sm disabled:opacity-30"
                            >

                                Previous

                            </button>

                            <span className="text-sm">

                                Page {page}

                            </span>

                            <button
                                type="button"
                                disabled={!data.next}
                                onClick={() => setPage(p => p + 1)}
                                className="border px-4 py-2 text-sm disabled:opacity-30"
                            >

                                Next

                            </button>

                        </div>

                    )}

                </div>


                {/* Customer review panel */}

                <div className="space-y-4">

                    {!token ? (

                        <div className="space-y-4 rounded-xl bg-neutral-50 p-6">

                            <h3 className="font-semibold">

                                Want to write a review?

                            </h3>

                            <p className="text-sm text-neutral-500">

                                Sign in to review your purchased products.

                            </p>

                            <Link
                                to="/shop/login"
                                className="block bg-black px-6 py-3 text-center text-sm text-white"
                            >

                                Sign In

                            </Link>

                        </div>

                    ) : !currentCustomerData ? (

                        <p className="py-6 text-sm text-neutral-500">

                            Checking purchase eligibility...

                        </p>

                    ) : currentCustomerData.error ? (

                        <div className="space-y-3 p-4">

                            <p role="alert">

                                {currentCustomerData.error}

                            </p>

                            <button
                                type="button"
                                onClick={refreshReviews}
                                className="underline"
                            >

                                Try again

                            </button>

                        </div>

                    ) : canReview ? (

                        <ReviewForm
                            key={
                                myReview
                                    ? `${myReview.id}-${myReview.updated_at}`
                                    : 'new-review'
                            }

                            review={myReview}

                            busy={busy}

                            onSave={handleSave}
                        />

                    ) : (

                        <div className="space-y-3 rounded-xl bg-neutral-50 p-6">

                            <h3 className="font-semibold">

                                Verified purchase only

                            </h3>

                            <p className="text-sm leading-relaxed text-neutral-500">

                                You must complete a purchase of this
                                product variant before writing a review.

                            </p>

                        </div>

                    )}


                    {myReview?.is_visible === false && (

                        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">

                            Your review is currently hidden from public view.

                        </p>

                    )}


                    {myReview && (

                        <button
                            type="button"

                            disabled={busy}

                            onClick={handleDelete}

                            className="flex items-center gap-2 text-sm text-red-600 hover:underline disabled:opacity-50"
                        >

                            <Trash2 size={16} />

                            Delete my review

                        </button>

                    )}

                </div>

            </div>

        </section>

    );

}