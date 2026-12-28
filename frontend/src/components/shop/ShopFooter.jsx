import { Link } from 'react-router-dom';

import {
    ArrowUp,
    ArrowUpRight,
    Truck,
    Store,
    Banknote
} from 'lucide-react';

import { useShop } from '../../store/shopStore';


const collections = [
    ['Men', '/shop/men'],
    ['Women', '/shop/women'],
    ['Kids', '/shop/kids'],
    ['Shoes', '/shop/shoes'],
    ['Bags', '/shop/bags'],
    ['All Fashion', '/shop']
];


function FooterLink({ to, children }) {

    return (
        <Link
            to={to}
            className="
                flex items-center gap-2 text-sm
                text-neutral-400 transition-colors
                hover:text-white
            "
        >
            {children}
        </Link>
    );

}


export default function ShopFooter() {

    const authenticated = useShop(
        state => Boolean(state.account && state.token)
    );


    function scrollToTop() {

        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        window.scrollTo({
            top: 0,
            behavior: reducedMotion ? 'auto' : 'smooth'
        });

    }


    return (

        <footer className="mt-16 bg-[#171717] text-white">

            <div className="mx-auto max-w-[1600px] px-6 md:px-12">

                <div className="
                    grid gap-12 py-16
                    sm:grid-cols-2 lg:grid-cols-5
                ">

                    {/* Brand */}

                    <div className="space-y-6 lg:col-span-2">

                        <Link to="/">

                            <h2 className="text-4xl font-black tracking-widest">
                                SMARTPOS.
                            </h2>

                            <span className="text-xs tracking-[0.4em] text-[#d6c3ac]">
                                FASHION
                            </span>

                        </Link>

                        <p className="max-w-sm text-sm leading-7 text-neutral-400">
                            Timeless essentials. Modern silhouettes.
                            Discover fashion for every occasion.
                        </p>

                        <Link
                            to="/shop"
                            className="
                                inline-flex items-center gap-5
                                border border-neutral-600 px-6 py-3
                                text-sm transition-colors
                                hover:bg-white hover:text-black
                            "
                        >
                            Explore Collections
                            <ArrowUpRight size={17} />
                        </Link>

                    </div>


                    {/* Collections */}

                    <div className="space-y-5">

                        <h3 className="font-semibold">
                            Collections
                        </h3>

                        <nav
                            aria-label="Footer collections"
                            className="space-y-4"
                        >

                            {collections.map(([name, path]) => (

                                <FooterLink
                                    key={path}
                                    to={path}
                                >
                                    {name}
                                </FooterLink>

                            ))}

                        </nav>

                    </div>


                    {/* Customer account */}

                    <div className="space-y-5">

                        <h3 className="font-semibold">
                            My Account
                        </h3>

                        <nav
                            aria-label="Footer account navigation"
                            className="space-y-4"
                        >

                            {authenticated ? (

                                <>

                                    <FooterLink to="/shop/profile">
                                        My Profile
                                    </FooterLink>

                                    <FooterLink to="/shop/orders">
                                        My Orders
                                    </FooterLink>

                                    <FooterLink to="/shop/wishlist">
                                        Wishlist
                                    </FooterLink>

                                </>

                            ) : (

                                <>

                                    <FooterLink to="/shop/login">
                                        Sign In
                                    </FooterLink>

                                    <FooterLink to="/shop/register">
                                        Create Account
                                    </FooterLink>

                                </>

                            )}

                            <FooterLink to="/shop/cart">
                                Shopping Bag
                            </FooterLink>

                        </nav>

                    </div>


                    {/* Shopping information */}

                    <div className="space-y-5">

                        <h3 className="font-semibold">
                            Shopping with Us
                        </h3>

                        <div className="space-y-5 text-sm text-neutral-400">

                            <div className="flex items-center gap-3">
                                <Truck size={20} className="text-[#d6c3ac]" />
                                Home Delivery
                            </div>

                            <div className="flex items-center gap-3">
                                <Store size={20} className="text-[#d6c3ac]" />
                                Store Pickup
                            </div>

                            <div className="flex items-center gap-3">
                                <Banknote size={20} className="text-[#d6c3ac]" />
                                Cash Payment
                            </div>

                        </div>

                    </div>

                </div>


                {/* Bottom footer */}

                <div className="
                    flex flex-col items-center justify-between
                    gap-5 border-t border-white/10 py-6
                    md:flex-row
                ">

                    <p className="text-xs text-neutral-400">
                        © {new Date().getFullYear()} SmartPOS Fashion.
                        All rights reserved.
                    </p>

                    <button
                        type="button"
                        onClick={scrollToTop}
                        className="
                            flex items-center gap-3 text-sm
                            text-neutral-400 hover:text-white
                        "
                    >
                        Back to top

                        <span className="
                            grid h-10 w-10 place-items-center
                            rounded-full border border-neutral-600
                            transition-colors hover:bg-white
                            hover:text-black
                        ">
                            <ArrowUp size={18} />
                        </span>

                    </button>

                </div>

            </div>

        </footer>

    );

}