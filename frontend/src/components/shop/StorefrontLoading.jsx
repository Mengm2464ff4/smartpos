export default function StorefrontLoading({ type = 'hero' }) {

    if (type === 'hero') {
        return (
            <div
                role="status"
                aria-label="Loading banners"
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
        );
    }

    return (
        <div
            role="status"
            aria-label="Loading collections"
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
    );
}