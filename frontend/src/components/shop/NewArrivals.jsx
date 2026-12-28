import ProductCarousel from './ProductCarousel';

import {
    getNewArrivals
} from '../../services/storefrontService';


export default function NewArrivals() {

    return (

        <ProductCarousel
            loadProducts={getNewArrivals}
            eyebrow="JUST LANDED"
            title="New Arrivals"
            description="Discover the latest additions to our collection."
            badge="NEW"
        />

    );
}