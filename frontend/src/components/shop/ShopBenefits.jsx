import { motion, MotionConfig } from 'framer-motion';

import {
    ShoppingBag,
    Truck,
    ShieldCheck,
    Banknote
} from 'lucide-react';


const benefits = [
    {
        icon: ShoppingBag,
        title: 'Easy Shopping',
        description: 'Find your everyday essentials in one place.'
    },
    {
        icon: Truck,
        title: 'Delivery & Pickup',
        description: 'Choose how you receive your products.'
    },
    {
        icon: ShieldCheck,
        title: 'Order Tracking',
        description: 'Follow the latest status of your orders.'
    },
    {
        icon: Banknote,
        title: 'Easy Payment',
        description: 'Pay in cash when receiving your order.'
    }
];


export default function ShopBenefits() {

    return (
        <MotionConfig reducedMotion="user">

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                {benefits.map(({ icon: Icon, title, description }, index) => (

                    <motion.article
                        key={title}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ y: -5 }}
                        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-lg"
                    >

                        <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                            <Icon size={25} />
                        </div>

                        <h3 className="font-bold text-slate-900">
                            {title}
                        </h3>

                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                            {description}
                        </p>

                    </motion.article>

                ))}

            </section>

        </MotionConfig>
    );
}