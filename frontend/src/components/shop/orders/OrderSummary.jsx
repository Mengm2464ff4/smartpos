import { Banknote } from 'lucide-react';

import { money } from '../../../utils/format';


export default function OrderSummary({ order }) {

    const quantity = order.items.reduce(

        (total, item) => total + item.quantity,

        0

    );


    return (

        <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6">

            <h2 className="text-xl font-semibold">

                Order Summary

            </h2>


            <div className="flex justify-between text-sm">

                <span className="text-neutral-500">

                    Total items

                </span>

                <span>{quantity}</span>

            </div>


            <div className="border-t border-neutral-200 pt-4">

                <div className="flex items-center justify-between">

                    <span className="font-medium">

                        Order Total

                    </span>

                    <span className="text-2xl font-semibold">

                        {money(order.total)}

                    </span>

                </div>

            </div>


            <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-4">

                <Banknote size={24} />

                <div className="space-y-1">

                    <p className="text-sm font-medium">

                        Payment Information

                    </p>

                    {order.payment ? (

                        <>

                            <p className="text-sm text-neutral-600">

                                Method: {order.payment.method}

                            </p>

                            <p className="text-sm text-green-700">

                                Recorded payment: {money(
                                    order.payment.amount
                                )}

                            </p>

                        </>

                    ) : (

                        <p className="text-sm text-neutral-500">

                            No payment recorded yet.

                        </p>

                    )}

                </div>

            </div>

        </section>

    );

}