import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ShoppingBag, ArrowUpRight } from 'lucide-react';

import ProductCard from '../../components/shop/ProductCard';
import { publicApi } from '../../services/api';
import { publicCategories } from '../../services/shopService';
import useStorefront from '../../hooks/useStorefront';
import WishlistButton from '../../components/shop/WishlistButton';
import StorefrontError from '../../components/shop/StorefrontError';
import StorefrontLoading from '../../components/shop/StorefrontLoading';

const fieldClass =
    'w-full border border-neutral-300 bg-white px-4 py-3 text-sm outline-none focus:border-black';

export default function Catalog({
    featured = false,
    categoryName = ''
}) {
    const [params, setParams] = useSearchParams();

    const { data: categories, loading: categoriesLoading, error: categoriesError,  retry: retryCategories } =
        useStorefront(publicCategories);

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [pagination, setPagination] = useState({});
    const [productRevision, setProductRevision] = useState(0);

    const selectedCategory = categories.find(
        item => item.name.trim().toLowerCase() ===
            categoryName.trim().toLowerCase()
    );

    const categoryId = featured
        ? ''
        : categoryName
            ? selectedCategory?.id
            : params.get('category') || '';

    const search = featured ? '' : params.get('search') || '';
    const ordering = featured ? '-created_at' : params.get('ordering') || '-created_at';
    const page = featured ? 1 : Number(params.get('page')) || 1;


    // Manually retry loading products
    function retryProducts() {
        setProductRevision(value => value + 1);

    }

    function updateFilter(name, value) {
        const next = new URLSearchParams(params);

        if (value) next.set(name, value);
        else next.delete(name);

        if (name !== 'page') next.delete('page');

        setParams(next, { replace: true });
    }

    // Wait for category information when required
const canLoadProducts =

    !categoryName ||

    (
        !categoriesLoading &&
        !categoriesError &&
        Boolean(selectedCategory)
    );


// Load products from Django
useEffect(() => {

    if (!canLoadProducts) return;

    const controller = new AbortController();


    async function loadProducts() {

        setLoading(true);

        setError('');


        try {

            const { data } = await publicApi.get(

                'shop/catalog/',

                {
                    params: {
                        search,
                        ordering,
                        page,

                        ...(categoryId
                            ? { category: categoryId }
                            : {})
                    },

                    signal: controller.signal
                }

            );


            if (controller.signal.aborted) return;


            setProducts(data.results);

            setPagination(data);

        } catch {

            if (!controller.signal.aborted) {

                setError('Unable to load products.');

            }

        } finally {

            if (!controller.signal.aborted) {

                setLoading(false);

            }

        }

    }


    loadProducts();

    return () => controller.abort();

    }, [
    canLoadProducts,
    categoryId,
    search,
    ordering,
    page,
    productRevision
    ]);

    
    const waiting = Boolean(

    categoryName && categoriesLoading

    );


    const missingCategory = Boolean(

    categoryName &&
    !categoriesLoading &&
    !categoriesError &&
    !selectedCategory

    );
    const visibleProducts = featured
        ? products.slice(0, 8)
        : products;

    return (
        <section className="w-full space-y-8">

            {/* Page heading */}
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={featured
                    ? 'flex items-center justify-between gap-4'
                    : 'space-y-4 bg-[#e8dfd3] px-6 py-16 md:px-12'}
            >
                <div>
                    <p className="mb-3 text-xs tracking-[0.25em] text-neutral-500">
                        SMARTPOS FASHION
                    </p>

                    <h2 className="text-3xl font-medium md:text-5xl">
                        {featured
                            ? 'Featured Products'
                            : categoryName
                                ? `${categoryName} Collection`
                                : 'All Fashion'}
                    </h2>
                </div>

                {featured && (
                    <Link
                        to="/shop"
                        className="flex items-center gap-2 text-sm underline underline-offset-4"
                    >
                        View All
                        <ArrowUpRight size={18} />
                    </Link>
                )}
            </motion.div>

            {/* Product filters */}
            {!featured && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-3.5 text-neutral-400"
                        />

                        <input
                            value={search}
                            onChange={e => updateFilter('search', e.target.value)}
                            placeholder="Search fashion..."
                            className={`${fieldClass} pl-10`}
                        />
                    </div>

                    {!categoryName && (
                        <select
                            value={categoryId}
                            onChange={e => updateFilter('category', e.target.value)}
                            className={fieldClass}
                        >
                            <option value="">All categories</option>

                            {categories.map(category => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    )}

                    <select
                        value={ordering}
                        onChange={e => updateFilter('ordering', e.target.value)}
                        className={fieldClass}
                    >
                        <option value="-created_at">Newest arrivals</option>
                        <option value="selling_price">Price: Low to High</option>
                        <option value="-selling_price">Price: High to Low</option>
                        <option value="name">Name: A–Z</option>
                    </select>

                </div>
            )}

            {!featured && !categoryName && categoriesError && (

         <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4">

             <p className="text-sm text-neutral-600">

               Unable to load category filters.

             </p>
 
           <button
             type="button"
            onClick={retryCategories}
            className="text-sm font-medium underline underline-offset-4"
           >

            Retry categories

        </button>

       </div>

      )}
            {/* Product grid */}
            {categoryName && categoriesError ? (

                 <StorefrontError
                     error="Unable to load this collection."
                    onRetry={retryCategories}
                />
            ) : missingCategory ? (

             <p className="py-16 text-center text-neutral-500">

                 This collection is not available yet.

            </p>

            ) : waiting || loading ? (

                <StorefrontLoading type="products" />

            ) : error ? (

                <StorefrontError
                    error={error}
                    onRetry={retryProducts}
                />

            ) : visibleProducts.length === 0 ? (

    <div className="flex flex-col items-center gap-4 py-20 text-neutral-500">

        <ShoppingBag size={45} strokeWidth={1} />

        <p>No products found.</p>

    </div>

) : (

    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">

        {visibleProducts.map(product => (

            <div
                key={product.id}
                className="relative"
            >

                <ProductCard product={product} />

                <WishlistButton
                    productId={product.id}
                    className="absolute right-3 top-3 z-10"
                />

            </div>

        ))}

    </div>

)}

            {/* Pagination */}
            {!featured &&
                canLoadProducts &&
                !loading &&
                !error &&
                !missingCategory &&
                products.length > 0 && (
                <div className="flex items-center justify-center gap-5 py-6">

                    <button
                        disabled={!pagination.previous}
                        onClick={() => updateFilter('page', page - 1)}
                        className="border border-neutral-300 px-5 py-3 text-sm disabled:opacity-30"
                    >
                        Previous
                    </button>

                    <span className="text-sm">
                        Page {page}
                    </span>

                    <button
                        disabled={!pagination.next}
                        onClick={() => updateFilter('page', page + 1)}
                        className="border border-neutral-300 px-5 py-3 text-sm disabled:opacity-30"
                    >
                        Next
                    </button>

                </div>
            )}

        </section>
    );
}