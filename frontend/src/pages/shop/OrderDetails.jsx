import { useEffect, useState } from 'react';

import {
    Link,
    Navigate,
    useParams
} from 'react-router-dom';

import {
    motion,
    MotionConfig
} from 'framer-motion';

import {
    ArrowLeft,
    RefreshCw,
    LoaderCircle
} from 'lucide-react';

import { useShop } from '../../store/shopStore';

import { getOrderDetails } from '../../services/orderService';

import OrderStatusBadge from '../../components/shop/orders/OrderStatusBadge';
import OrderTimeline from '../../components/shop/orders/OrderTimeline';
import OrderItems from '../../components/shop/orders/OrderItems';
import OrderSummary from '../../components/shop/orders/OrderSummary';
import DeliveryDetails from '../../components/shop/orders/DeliveryDetails';
import KHQRPaymentPanel from '../../components/shop/payments/KHQRPaymentPanel';


export default function OrderDetails() {

    const { id } = useParams();

    const token = useShop(state => state.token);

    const [result, setResult] = useState(null);

    const [revision, setRevision] = useState(0);


    // Load real customer order

    useEffect(() => {

        if (!token) return;

        const controller = new AbortController();

        setResult(null);

        getOrderDetails(
            id,
            token,
            controller.signal
        )
            .then(data => {

                if (!controller.signal.aborted) {

                    setResult({
                        id,
                        token,
                        data
                    });

                }

            })
            .catch(error => {

                if (!controller.signal.aborted) {

                    setResult({
                        id,
                        token,
                        error: error.message
                    });

                }

            });

        return () => controller.abort();

    }, [id, token, revision]);


    function refreshOrder() {

        setRevision(value => value + 1);

    }


    if (!token) {

        return <Navigate to="/shop/login" replace />;

    }


    // Loading state

    if (
        !result ||
        result.id !== id ||
        result.token !== token
    ) {

        return (

            <div className="flex min-h-[60vh] items-center justify-center gap-3">

                <LoaderCircle
                    size={25}
                    className="animate-spin"
                />

                Loading order details...

            </div>

        );

    }


    // Error state

    if (result.error) {

        return (

            <div className="space-y-5 py-24 text-center">

                <h2 className="text-2xl font-semibold">

                    Unable to load your order

                </h2>

                <p role="alert" className="text-neutral-500">

                    {result.error}

                </p>

                <button
                    type="button"
                    onClick={refreshOrder}
                    className="bg-black px-6 py-3 text-white"
                >

                    Try Again

                </button>

                <Link
                    to="/shop/orders"
                    className="block underline"
                >

                    Return to My Orders

                </Link>

            </div>

        );

    }


    const order = result.data;


    return (

        <MotionConfig reducedMotion="user">

            <motion.section
                initial={{ opacity: 0, y: 12 }}

                animate={{ opacity: 1, y: 0 }}

                className="
                    mx-auto min-h-[65vh] w-full
                    max-w-[1500px] space-y-8
                    px-4 py-10 md:px-8
                "
            >

                {/* Back navigation */}

                <Link
                    to="/shop/orders"

                    className="
                        inline-flex items-center gap-2
                        text-sm text-neutral-500
                        hover:text-black
                    "
                >

                    <ArrowLeft size={18} />

                    Back to My Orders

                </Link>


                {/* Header */}

                <div className="flex flex-wrap items-center justify-between gap-5 border-b pb-6">

                    <div className="space-y-3">

                        <div className="flex flex-wrap items-center gap-3">

                            <h1 className="text-3xl font-medium md:text-4xl">

                                Order #{String(order.id).padStart(6, '0')}

                            </h1>

                            <OrderStatusBadge
                                status={order.status}
                            />

                        </div>

                        <p className="text-sm text-neutral-500">

                            Placed on {new Date(
                                order.created_at
                            ).toLocaleString()}

                        </p>

                    </div>


                    <button
                        type="button"

                        onClick={refreshOrder}

                        className="
                            flex items-center gap-2 rounded-md
                            border px-4 py-3 text-sm
                            hover:bg-neutral-100
                        "
                    >

                        <RefreshCw size={17} />

                        Refresh Status

                    </button>

                </div>


                {/* Main order layout */}

                <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">

                    {/* Left side */}

                    <div className="min-w-0 space-y-6">

                        <OrderItems
                            items={order.items}
                            status={order.status}
                        />

                        <DeliveryDetails order={order} />

                    </div>


                    {/* Right side */}

                    <div className="space-y-6">

                      <OrderTimeline
                        tracking={order.tracking}
                    />

                    {order.payment_method === 'KHQR' && (

                    <KHQRPaymentPanel
                        key={order.id}
                        order={order}
                    />

                    )}

                    <OrderSummary order={order} />

                    </div>

                </div>

            </motion.section>

        </MotionConfig>

    );

}