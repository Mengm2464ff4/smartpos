import { Link } from 'react-router-dom';

import {
    ImageOff,
    RotateCcw,
    Star
} from 'lucide-react';

import { money } from '../../../utils/format';


export default function OrderItems({
    items = [],
    status
}) {

    return (

        <section className="rounded-xl border border-neutral-200 bg-white p-6">

            <h2 className="mb-5 text-xl font-semibold">

                Order Items

            </h2>


            <div className="divide-y divide-neutral-200">

                {items.map(item => {

                    const product = item.product_details;

                    return (

                        <article
                            key={item.product}
                            className="flex gap-4 py-6"
                        >

                            {/* Product image */}

                            <div className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-100">

                                {product?.image ? (

                                    <img
                                        src={product.image}

                                        alt={item.product_name}

                                        className="h-full w-full object-cover"
                                    />

                                ) : (

                                    <div className="grid h-full place-items-center text-neutral-400">

                                        <ImageOff size={25} />

                                    </div>

                                )}

                            </div>


                            {/* Purchased product details */}

                            <div className="flex-1 space-y-2">

                                <h3 className="font-medium">

                                    {item.product_name}

                                </h3>

                                <p className="text-sm text-neutral-500">

                                    {[product?.color, product?.size]
                                        .filter(Boolean)
                                        .join(' / ')}

                                </p>

                                <p className="text-sm text-neutral-500">

                                    Quantity: {item.quantity}

                                </p>

                                <p className="font-semibold">

                                    {money(item.unit_price)}

                                </p>


                                <div className="flex flex-wrap gap-3 pt-2">

                                    {product?.available && (

                                        <Link
                                            to={`/shop/products/${item.product}`}

                                            className="
                                                flex items-center gap-2
                                                rounded-md border px-3
                                                py-2 text-xs
                                                hover:bg-neutral-100
                                            "
                                        >

                                            <RotateCcw size={15} />

                                            Buy Again

                                        </Link>

                                    )}


                                    {status === 'COMPLETED' && product && (

                                        <Link
                                            to={`/shop/products/${item.product}#reviews`}

                                            className="
                                                flex items-center gap-2
                                                rounded-md bg-black
                                                px-3 py-2 text-xs text-white
                                            "
                                        >

                                            <Star size={15} />

                                            Write a Review

                                        </Link>

                                    )}

                                </div>

                            </div>


                            {/* Historical line total */}

                            <span className="shrink-0 font-semibold">

                                {money(item.total)}

                            </span>

                        </article>

                    );

                })}

            </div>

        </section>

    );

}