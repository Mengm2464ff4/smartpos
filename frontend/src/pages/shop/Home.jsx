import { MotionConfig } from 'framer-motion';

import HeroSection from '../../components/shop/HeroSection';
import FashionCollections from '../../components/shop/FashionCollections';
import FeaturedProducts from '../../components/shop/FeaturedProducts';
import NewArrivals from '../../components/shop/NewArrivals';
import PromotionalBanner from '../../components/shop/PromotionalBanner';
import BestSellers from '../../components/shop/BestSellers';
import ShopBenefits from '../../components/shop/ShopBenefits';


export default function Home() {

    return (

        <MotionConfig reducedMotion="user">

            <div className="w-full space-y-10 md:space-y-14">

                <HeroSection />

                <FashionCollections />

                <FeaturedProducts />

                <NewArrivals />

                <PromotionalBanner />

                <BestSellers />

                <ShopBenefits />

            </div>

        </MotionConfig>

    );
}