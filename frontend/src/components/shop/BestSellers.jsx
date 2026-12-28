import ProductCarousel from './ProductCarousel';

import {
    getBestSellersSection
} from '../../services/storefrontService';


export default function BestSellers() {

    return (

        <ProductCarousel

            loadProducts={getBestSellersSection}

            eyebrow="CUSTOMER FAVORITES"

            title="Best Sellers"

            description="Discover the styles our customers love most."

            badge="BEST SELLER"

            featuredContent={{

                title: 'Featured Products',

                description:
                    'Explore available styles from our collection.',

                eyebrow: null,

                badge: null

            }}

        />

    );

}