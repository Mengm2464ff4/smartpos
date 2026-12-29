import { useEffect, useState } from 'react';

import { LoaderCircle } from 'lucide-react';


export default function StorefrontLoading({
    type = 'hero'
}) {

    const [slow, setSlow] = useState(false);


    // Show a message after 5 seconds
    useEffect(() => {

        const timer = setTimeout(() => {

            setSlow(true);

        }, 5000);

        return () => clearTimeout(timer);

    }, []);


    return (

        <div
            role="status"
            aria-live="polite"
            className="space-y-5"
        >

            {/* Slow connection message */}

            {slow ? (

                <div className="flex items-center justify-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4">

                    <LoaderCircle
                        size={22}
                        className="shrink-0 motion-safe:animate-spin text-neutral-500"
                    />

                    <div>

                        <p className="text-sm font-medium">

                            Connecting to SmartPOS...

                        </p>

                        <p className="mt-1 text-xs text-neutral-500">

                            This is taking longer than usual.
                            Please wait a moment.

                        </p>

                    </div>

                </div>

            ) : (

                <span className="sr-only">

                    Loading storefront content...

                </span>

            )}


            {/* Product skeleton */}

            {type === 'products' ? (

                <div
                    aria-hidden="true"
                    className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
                >

                    {[1, 2, 3, 4].map(id => (

                        <div
                            key={id}
                            className="space-y-3 motion-safe:animate-pulse"
                        >

                            <div className="aspect-[3/4] rounded-lg bg-neutral-200" />

                            <div className="h-4 w-3/4 rounded bg-neutral-200" />

                            <div className="h-4 w-1/3 rounded bg-neutral-200" />

                        </div>

                    ))}

                </div>

            ) : type === 'hero' ? (

                /* Hero banner skeleton */

                <div
                    aria-hidden="true"
                    className="grid overflow-hidden rounded-xl bg-neutral-200 motion-safe:animate-pulse lg:grid-cols-2"
                >

                    <div className="flex min-h-[400px] flex-col justify-center gap-6 p-10">

                        <div className="h-4 w-40 rounded bg-neutral-300" />

                        <div className="h-12 w-3/4 rounded bg-neutral-300" />

                        <div className="h-12 w-1/2 rounded bg-neutral-300" />

                        <div className="h-12 w-40 rounded bg-neutral-300" />

                    </div>

                    <div className="min-h-[380px] bg-neutral-300" />

                </div>

            ) : (

                /* Fashion collection skeleton */

                <div
                    aria-hidden="true"
                    className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
                >

                    {[1, 2, 3].map(id => (

                        <div
                            key={id}
                            className="space-y-4 motion-safe:animate-pulse"
                        >

                            <div className="h-[400px] rounded-lg bg-neutral-200" />

                            <div className="h-5 w-1/2 rounded bg-neutral-200" />

                            <div className="h-4 w-3/4 rounded bg-neutral-200" />

                        </div>

                    ))}

                </div>

            )}

        </div>

    );

}