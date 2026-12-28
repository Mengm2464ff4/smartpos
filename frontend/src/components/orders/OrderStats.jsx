import {
    ShoppingBag,
    Clock,
    PackageCheck,
    Truck,
    CircleCheck,
    XCircle
} from 'lucide-react';

import { motion } from 'framer-motion';


export default function OrderStats({ summary }) {

    const counts = summary?.statuses || {};

    const cards = [

        {
            label: 'Total Orders',
            value: summary?.total,
            icon: ShoppingBag,
            color: 'bg-teal-50 text-teal-700'
        },

        {
            label: 'Pending',
            value: counts.PENDING,
            icon: Clock,
            color: 'bg-amber-50 text-amber-700'
        },

        {
            label: 'Confirmed',
            value: counts.CONFIRMED,
            icon: PackageCheck,
            color: 'bg-blue-50 text-blue-700'
        },

        {
            label: 'Out for Delivery',
            value: counts.OUT_FOR_DELIVERY,
            icon: Truck,
            color: 'bg-purple-50 text-purple-700'
        },

        {
            label: 'Completed',
            value: counts.COMPLETED,
            icon: CircleCheck,
            color: 'bg-green-50 text-green-700'
        },

        {
            label: 'Cancelled',
            value: counts.CANCELLED,
            icon: XCircle,
            color: 'bg-red-50 text-red-700'
        }

    ];


    return (

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">

            {cards.map((item, index) => {

                const Icon = item.icon;

                return (

                    <motion.div
                        key={item.label}

                        initial={{ opacity: 0, y: 12 }}

                        animate={{ opacity: 1, y: 0 }}

                        transition={{ delay: index * 0.06 }}

                        className="
                            space-y-4 rounded-xl
                            border border-neutral-200
                            bg-white p-5
                        "
                    >

                        <div
                            className={`
                                grid h-11 w-11
                                place-items-center rounded-lg
                                ${item.color}
                            `}
                        >

                            <Icon size={22} />

                        </div>

                        <div>

                            <p className="text-xs text-neutral-500">

                                {item.label}

                            </p>

                            <h3 className="mt-2 text-3xl font-semibold">

                                {item.value ?? '—'}

                            </h3>

                        </div>

                    </motion.div>

                );

            })}

        </div>

    );

}