import { useEffect, useRef, useState } from 'react';

import {
    X,
    LoaderCircle
} from 'lucide-react';

import { getStaffOrder } from '../../services/onlineOrderService';

import { errorText } from '../../services/api';

import { money } from '../../utils/format';

import OrderStatusBadge from '../shop/orders/OrderStatusBadge';
import OrderTimeline from '../shop/orders/OrderTimeline';
import DeliveryDetails from '../shop/orders/DeliveryDetails';
import OrderSummary from '../shop/orders/OrderSummary';
import PaymentStatusBadge from './PaymentStatusBadge';
import OrderStatusActions from './OrderStatusActions';


export default function OrderDetailsModal({
    orderId,
    revision,
    busy,
    onClose,
    onUpdate
}) {

    const dialogRef = useRef(null);

    const [order, setOrder] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');


    // Open accessible dialog

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog.showModal();

        return () => {

            if (dialog.open) {
                dialog.close();
            }

        };

    }, []);


    // Load order details

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);

        setError('');

        getStaffOrder(
            orderId,
            controller.signal
        )
            .then(data => {

                if (!controller.signal.aborted) {
                    setOrder(data);
                }

            })
            .catch(error => {

                if (!controller.signal.aborted) {
                    setError(errorText(error));
                }

            })
            .finally(() => {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            });

        return () => controller.abort();

    }, [orderId, revision]);


    return (

        <dialog
            ref={dialogRef}

            onCancel={event => {
                event.preventDefault();
                onClose();
            }}

            className="
                m-auto max-h-[90vh]
                w-[95vw] max-w-5xl
                overflow-y-auto rounded-2xl
                bg-white p-0 shadow-2xl
                backdrop:bg-black/50
            "
        >

            {/* Modal header */}

            <div className="sticky top-0 z-20 flex items-center justify-between border-b bg-white p-5">

                <h2 className="text-xl font-semibold">

                    Order #{String(orderId).padStart(6, '0')}

                </h2>


                <button
                    type="button"

                    onClick={onClose}

                    aria-label="Close order details"

                    className="rounded-full p-2 hover:bg-neutral-100"
                >

                    <X size={23} />

                </button>

            </div>


            {/* Loading */}

            {loading ? (

                <div className="flex items-center justify-center gap-3 py-24">

                    <LoaderCircle
                        className="animate-spin"
                        size={25}
                    />

                    Loading order...

                </div>

            ) : error ? (

                <p role="alert" className="p-8 text-red-600">

                    {error}

                </p>

            ) : order && (

                <div className="space-y-6 p-6">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <OrderStatusBadge
                            status={order.status}
                        />

                        <OrderStatusActions
                            order={order}
                            busy={busy}
                            onUpdate={onUpdate}
                        />

                    </div>


                    <div className="grid items-start gap-6 lg:grid-cols-2">

                        <div className="space-y-6">

                            {/* Purchased products */}

                            <section className="rounded-xl border p-5">

                                <h3 className="mb-4 font-semibold">

                                    Ordered Products

                                </h3>


                                <div className="divide-y">

                                    {order.items.map(item => (

                                        <div
                                            key={item.product}

                                            className="flex items-center gap-3 py-4"
                                        >

                                            <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-neutral-100">

                                                {item.product_details?.image && (

                                                    <img
                                                        src={item.product_details.image}

                                                        alt={item.product_name}

                                                        className="h-full w-full object-cover"
                                                    />

                                                )}

                                            </div>


                                            <div className="min-w-0 flex-1">

                                                <p className="text-sm font-medium">

                                                    {item.product_name}

                                                </p>

                                                <p className="text-xs text-neutral-500">

                                                    Qty: {item.quantity}

                                                </p>

                                            </div>


                                            <strong className="text-sm">

                                                {money(item.total)}

                                            </strong>

                                        </div>

                                    ))}

                                </div>

                            </section>


                            <DeliveryDetails order={order} />

                        </div>


                        <div className="space-y-6">

                            <OrderTimeline
                                tracking={order.tracking}
                            />

                           {/* Payment information */}

<section className="space-y-4 rounded-xl border bg-white p-5">

    <h3 className="font-semibold">

        Payment Information

    </h3>

    <div className="flex items-center justify-between gap-3 text-sm">

        <span className="text-neutral-500">
            Payment Method
        </span>

        <strong>

            {order.payment_method === 'KHQR'
                ? 'ABA KHQR (Sandbox)'
                : order.payment_method === 'CASH'
                    ? 'Cash'
                    : 'Unknown'}

        </strong>

    </div>

    <div className="flex items-center justify-between gap-3 text-sm">

        <span className="text-neutral-500">
            Payment Status
        </span>

        <PaymentStatusBadge
            status={order.payment_status}
            method={order.payment_method}
        />

    </div>

    {order.payment_status === 'PAID' &&
        order.payment?.amount != null && (

        <div className="flex justify-between border-t pt-4 text-sm">

            <span className="text-neutral-500">
                Recorded Payment
            </span>

            <strong className="text-green-700">

                {money(order.payment.amount)}

            </strong>

        </div>

    )}

    {order.payment_method === 'KHQR' &&
        order.payment_status === 'PAID' &&
        !order.sale && (

        <p className="rounded-md bg-green-50 p-3 text-xs text-green-700">

            Payment verified. The POS sale will be
            recorded when the order is completed.

        </p>

    )}

    {order.payment_method === 'CASH' &&
        order.payment_status === 'UNPAID' && (

        <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-700">

            Collect cash when fulfilling the order.

        </p>

    )}

</section>

<OrderSummary order={order} />

                        </div>

                    </div>

                </div>

            )}

        </dialog>

    );

}