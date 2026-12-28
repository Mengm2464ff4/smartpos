import { motion } from 'framer-motion';

import {
    ShoppingBag,
    PackageCheck,
    Truck,
    Check,
    CircleCheck,
    XCircle
} from 'lucide-react';


const icons = {

    PENDING: ShoppingBag,

    CONFIRMED: PackageCheck,

    OUT_FOR_DELIVERY: Truck,

    COMPLETED: CircleCheck,

    CANCELLED: XCircle

};


export default function OrderTimeline({ tracking = [] }) {

    return (

        <section className="rounded-xl border border-neutral-200 bg-white p-6">

            <h2 className="mb-7 text-xl font-semibold">

                Order Tracking

            </h2>


            <ol className="space-y-2">

                {tracking.map((step, index) => {

                    const completed = step.state === 'completed';

                    const current = step.state === 'current';

                    const cancelled = step.state === 'cancelled';

                    const Icon = completed
                        ? Check
                        : icons[step.code] || ShoppingBag;


                    const color = cancelled
                        ? 'bg-red-100 text-red-600'
                        : completed
                            ? 'bg-green-100 text-green-700'
                            : current
                                ? 'bg-black text-white'
                                : 'bg-neutral-100 text-neutral-400';


                    return (

                        <motion.li
                            key={step.code}

                            initial={{ opacity: 0, x: -10 }}

                            animate={{ opacity: 1, x: 0 }}

                            transition={{
                                delay: index * 0.12
                            }}

                            className="relative flex gap-4 pb-7 last:pb-0"
                        >

                            {index < tracking.length - 1 && (

                                <div
                                    className={`
                                        absolute bottom-0 left-5
                                        top-11 w-px
                                        ${completed
                                            ? 'bg-green-300'
                                            : 'bg-neutral-200'}
                                    `}
                                />

                            )}


                            <div
                                className={`
                                    relative z-10 grid h-11 w-11
                                    shrink-0 place-items-center
                                    rounded-full ${color}
                                `}
                            >

                                <Icon size={21} />

                            </div>


                            <div className="space-y-1 pt-1">

                                <h3
                                    className={
                                        step.state === 'pending'
                                            ? 'font-medium text-neutral-400'
                                            : 'font-medium'
                                    }
                                >

                                    {step.label}

                                </h3>

                                {step.date && (

                                    <p className="text-xs text-neutral-500">

                                        {new Date(
                                            step.date
                                        ).toLocaleString()}

                                    </p>

                                )}

                                {current && (

                                    <p className="text-xs font-medium">

                                        Current status

                                    </p>

                                )}

                            </div>

                        </motion.li>

                    );

                })}

            </ol>

        </section>

    );

}