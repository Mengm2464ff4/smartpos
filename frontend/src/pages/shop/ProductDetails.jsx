import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';

import {
    ShoppingBag,
    Minus,
    Plus,
    Truck,
    Banknote,
    ArrowLeft,
    CheckCircle2
} from 'lucide-react';

import toast from 'react-hot-toast';

import ProductGallery from '../../components/shop/ProductGallery';
import ProductOptions from '../../components/shop/ProductOptions';
import WishlistButton from '../../components/shop/WishlistButton';
import ProductReviews from '../../components/shop/reviews/ProductReviews';

import {
    getProductDetails,
    getStyleVariants
} from '../../services/productService';

import { useShopCart } from '../../store/shopStore';
import { money } from '../../utils/format';


function ProductDetailsContent({ id }) {
    const [product, setProduct] = useState(null);
    const [variants, setVariants] = useState([]);
    const [detail, setDetail] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [galleryError, setGalleryError] = useState(false);

    const cartItems = useShopCart(state => state.items);

    // Load initial product and its variants
    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const data = await getProductDetails(
                    id,
                    controller.signal
                );

                const options = data.style
                    ? await getStyleVariants(
                        data.style,
                        controller.signal
                    )
                    : [data];

                if (controller.signal.aborted) return;

                setProduct(data);
                setDetail(data);
                setVariants(
                    options.some(item => item.id === data.id)
                        ? options
                        : [data, ...options]
                );

            } catch {
                if (!controller.signal.aborted) {
                    setError('Unable to load this product.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => controller.abort();
    }, [id]);


    // Load gallery when changing variant
    const productId = product?.id;

    useEffect(() => {
        if (!productId || detail?.id === productId) return;

        const controller = new AbortController();

        setGalleryError(false);

        getProductDetails(productId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setDetail(data);
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setGalleryError(true);
                }
            });

        return () => controller.abort();
    }, [productId, detail?.id]);


    const existingQuantity = cartItems.find(
        item => item.id === productId
    )?.quantity || 0;

    const remaining = Math.max(0, 100 - existingQuantity);


    function selectVariant(variant) {
        setProduct(variant);
        setQuantity(1);
        setGalleryError(false);
    }


    function addToBag() {
        if (!product?.available) {
            toast.error('This variant is sold out.');
            return;
        }

        const cart = useShopCart.getState();

        const current = cart.items.find(
            item => item.id === product.id
        )?.quantity || 0;

        if (current + quantity > 100) {
            toast.error('Maximum 100 units per product.');
            return;
        }

        cart.add(product);
        cart.quantity(product.id, current + quantity);

        toast.success('Added to your shopping bag');
    }


    if (loading) {
        return (
            <div className="grid gap-8 motion-safe:animate-pulse lg:grid-cols-2">
                <div className="aspect-[4/5] rounded-lg bg-neutral-200" />

                <div className="space-y-6 py-10">
                    {[1, 2, 3, 4].map(item => (
                        <div
                            key={item}
                            className="h-10 rounded bg-neutral-200"
                        />
                    ))}
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="space-y-4 py-20 text-center">
                <p>{error || 'Product not found.'}</p>
                <Link to="/shop" className="underline">
                    Return to shop
                </Link>
            </div>
        );
    }

    const galleryProduct = detail?.id === product.id
        ? detail
        : product;


    return (
        <MotionConfig reducedMotion="user">

            <motion.section
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-8 py-4"
            >

                {/* Breadcrumb */}
                <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
                    <Link to="/">Home</Link>
                    <span>/</span>
                    <Link to="/shop">Fashion</Link>
                    <span>/</span>
                    <Link to={`/shop?category=${product.category}`}>
                        {product.category_name}
                    </Link>
                    <span>/</span>
                    <span className="text-black">
                        {product.style_name || product.name}
                    </span>
                </div>


                <div className="grid items-start gap-8 lg:grid-cols-2 xl:gap-16">

                    {/* Product photographs */}
                    <div className="lg:sticky lg:top-32">
                        <ProductGallery
                            key={product.id}
                            product={galleryProduct}
                        />

                        {galleryError && (
                            <p className="mt-2 text-sm text-neutral-500">
                                Additional photographs are unavailable.
                            </p>
                        )}
                    </div>


                    {/* Product information */}
                    <div className="space-y-7 py-4 lg:py-8">

                        <div className="space-y-4">
                            <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">
                                {product.brand_name || product.category_name}
                            </p>

                            <h1 className="text-3xl font-medium tracking-tight md:text-5xl">
                                {product.style_name || product.name}
                            </h1>

                            <motion.p
                                key={product.selling_price}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-3xl font-semibold"
                            >
                                {money(product.selling_price)}
                            </motion.p>

                            <div className={`flex items-center gap-2 text-sm ${
                                product.available
                                    ? 'text-green-700'
                                    : 'text-red-600'
                            }`}>
                                {product.available ? (
                                    <>
                                        <CheckCircle2 size={17} />
                                        In stock
                                    </>
                                ) : (
                                    'Sold out'
                                )}
                            </div>

                            <p className="leading-relaxed text-neutral-600">
                                {product.description}
                            </p>
                        </div>


                        <div className="border-t border-neutral-200 pt-6">
                            <ProductOptions
                                product={product}
                                variants={variants}
                                onSelect={selectVariant}
                            />
                        </div>


                        {/* Quantity */}
                        <div className="space-y-3">
                            <p className="text-sm font-medium">
                                Quantity
                            </p>

                            <div className="inline-flex items-center border border-neutral-300">
                                <button
                                    type="button"
                                    disabled={quantity <= 1}
                                    onClick={() => setQuantity(q => q - 1)}
                                    aria-label="Decrease quantity"
                                    className="p-4 disabled:opacity-30"
                                >
                                    <Minus size={18} />
                                </button>

                                <span className="w-12 text-center">
                                    {quantity}
                                </span>

                                <button
                                    type="button"
                                    disabled={
                                        !product.available ||
                                        quantity >= remaining
                                    }
                                    onClick={() => setQuantity(q => q + 1)}
                                    aria-label="Increase quantity"
                                    className="p-4 disabled:opacity-30"
                                >
                                    <Plus size={18} />
                                </button>
                            </div>
                        </div>


                        {/* Add to bag */}
                     
{/* Add to bag & Wishlist */}
<div className="flex gap-3">

    <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={addToBag}
        disabled={
            !product.available ||
            quantity > remaining
        }
        className="
            flex flex-1 items-center justify-center
            gap-3 bg-black px-6 py-5
            font-medium text-white
            transition-colors
            hover:bg-neutral-800
            disabled:cursor-not-allowed
            disabled:bg-neutral-300
        "
    >

        <ShoppingBag size={22} />

        {product.available
            ? `Add to Bag — ${money(
                Number(product.selling_price) * quantity
            )}`
            : 'Sold Out'
        }

    </motion.button>

    {/* Wishlist Button */}
    <WishlistButton
        productId={product.id}
        className="
            !h-auto !w-16 shrink-0 self-stretch
            !rounded-none !shadow-none
            border border-neutral-300
        "
    />

</div>
                        {existingQuantity > 0 && (
                            <Link
                                to="/shop/cart"
                                className="block text-center text-sm underline underline-offset-4"
                            >
                                View shopping bag
                            </Link>
                        )}


                        {/* Delivery information */}
                        <div className="grid gap-4 border-y border-neutral-200 py-6 sm:grid-cols-2">

                            <div className="flex items-center gap-3">
                                <Truck size={25} strokeWidth={1.5} />

                                <div>
                                    <p className="text-sm font-medium">
                                        Delivery & Pickup
                                    </p>
                                    <p className="text-xs text-neutral-500">
                                        Choose at checkout
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Banknote size={25} strokeWidth={1.5} />

                                <div>
                                    <p className="text-sm font-medium">
                                        Easy Payment
                                    </p>
                                    <p className="text-xs text-neutral-500">
                                        Pay when receiving
                                    </p>
                                </div>
                            </div>

                        </div>


                        {/* Product information accordion */}
                        <div className="divide-y divide-neutral-200">

                            <details className="py-4">
                                <summary className="cursor-pointer font-medium">
                                    Product Details
                                </summary>

                                <div className="mt-4 space-y-2 text-sm text-neutral-500">
                                    <p>{product.description}</p>
                                    <p>Brand: {product.brand_name || 'Unspecified'}</p>
                                    <p>Category: {product.category_name}</p>
                                    <p>Color: {product.color || '—'}</p>
                                    <p>Size: {product.size || '—'}</p>
                                </div>
                            </details>

                            <details className="py-4">
                                <summary className="cursor-pointer font-medium">
                                    Delivery Information
                                </summary>

                                <p className="mt-4 text-sm leading-relaxed text-neutral-500">
                                    Select home delivery or store pickup
                                    during checkout.
                                </p>
                            </details>

                        </div>


                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
                        >
                            <ArrowLeft size={17} />
                            Continue Shopping
                        </Link>

                    </div>

                </div>
                {/* Product reviews */}
                <ProductReviews 
                key={product.id}
                productId={product.id} 
                />
            </motion.section>

        </MotionConfig>
    );
}


export default function ProductDetails() {
    const { id } = useParams();

    return <ProductDetailsContent key={id} id={id} />;
}