import {
    Check,
    Truck,
    PackageCheck,
    LoaderCircle,
    Lock
} from 'lucide-react';

import { motion } from 'framer-motion';


function getNextAction(order) {

    if (order.status === 'PENDING') {

        return {
            status: 'CONFIRMED',
            label: 'Confirm Order',
            icon: PackageCheck
        };

    }

    if (
        order.status === 'CONFIRMED' &&
        order.fulfillment === 'DELIVERY'
    ) {

        return {
            status: 'OUT_FOR_DELIVERY',
            label: 'Dispatch Order',
            icon: Truck
        };

    }

    if (
        order.status === 'CONFIRMED' &&
        ['PICKUP', 'STORE_PICKUP'].includes(order.fulfillment)
    ) {

        return {
            status: 'COMPLETED',
            label: 'Complete Pickup',
            icon: Check
        };

    }

    if (order.status === 'OUT_FOR_DELIVERY') {

        return {
            status: 'COMPLETED',
            label: 'Complete Order',
            icon: Check
        };

    }

    return null;

}


export default function OrderStatusActions({
    order,
    busy,
    onUpdate
}) {

    const action = getNextAction(order);

    if (!action) return null;

    const Icon = action.icon;

    const unknownMethod = ![
        'CASH',
        'KHQR'
    ].includes(order.payment_method);

    const unverifiedKHQR =
        order.payment_method === 'KHQR' &&
        order.payment_status !== 'PAID';

    const blocked = unknownMethod || unverifiedKHQR;

    // Protect orders with unverified online payments
    if (blocked) {

        return (

            <button
                type="button"
                disabled
                title="Confirm payment information before processing this order."
                className="
                    inline-flex cursor-not-allowed
                    items-center gap-2 rounded-lg
                    border border-neutral-200
                    bg-neutral-100 px-3 py-2
                    text-xs text-neutral-500
                "
            >

                <Lock size={15} />

                {unknownMethod
                    ? 'Check Payment Method'
                    : 'Payment Not Verified'}

            </button>

        );

    }

    return (

        <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            onClick={() => {

                if (!busy && !blocked) {

                    onUpdate(order, action.status);

                }

            }}
            className="
                inline-flex items-center gap-2
                rounded-lg bg-teal-700
                px-3 py-2 text-xs font-medium
                text-white hover:bg-teal-800
                disabled:cursor-not-allowed
                disabled:opacity-50
            "
        >

            {busy ? (

                <LoaderCircle
                    size={15}
                    className="animate-spin"
                />

            ) : (

                <Icon size={15} />

            )}

            {action.label}

        </motion.button>

    );

}