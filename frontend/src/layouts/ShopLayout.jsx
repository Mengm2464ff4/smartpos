import { Outlet } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';

import ShopNavbar from '../components/shop/ShopNavbar';
import ShopFooter from '../components/shop/ShopFooter';


export default function ShopLayout() {

    return (

        <MotionConfig reducedMotion="user">

            <div className="flex min-h-screen flex-col bg-[#faf9f6] text-neutral-900">

                <ShopNavbar />

                <main className="w-full flex-1 px-3 py-4 sm:px-5 lg:px-8">

                    <Outlet />

                </main>

                <ShopFooter />

            </div>

        </MotionConfig>

    );

}