import ProductCarousel from './ProductCarousel';

import {
    getBestSellers
} from '../../services/storefrontService';


export default function BestSellers() {

    return (
        <ProductCarousel
            loadProducts={getBestSellers}
            eyebrow="CUSTOMER FAVORITES"
            title="Best Sellers"
            description="Discover the styles our customers love most."
            badge="BEST SELLER"
        />
    );
}