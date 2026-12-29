import {
    WifiOff,
    RefreshCw
} from 'lucide-react';


export default function StorefrontError({
    error,
    onRetry
}) {

    return (

        <div className="flex flex-col items-center gap-4 rounded-xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">

            <WifiOff
                size={36}
                strokeWidth={1.5}
                className="text-neutral-400"
            />

            <h3 className="text-lg font-medium">

                Connection unavailable

            </h3>

            <p
                role="alert"
                className="max-w-md text-sm text-neutral-500"
            >

                {error || 'Unable to load storefront content.'}

            </p>

            <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 rounded-md bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
            >

                <RefreshCw size={16} />

                Try Again

            </button>

        </div>

    );

}