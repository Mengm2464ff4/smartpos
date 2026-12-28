import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart } from 'lucide-react';

import {
    ShoppingBag,
    UserRound,
    Menu,
    X,
    LogOut
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useShop, useShopCart } from '../../store/shopStore';
import { customerSignOut } from '../../services/shopService';
import { useWishlist } from '../../store/wishlistStore';

export default function ShopNavbar() {

    const navigate = useNavigate();

    const [open, setOpen] = useState(false);

    const { account, token } = useShop();
    
    const wishlistCount = useWishlist(state =>
    state.token === token
        ? state.items.length
        : 0
);

const loadWishlist = useWishlist(
    state => state.loadWishlist
);

useEffect(() => {

    loadWishlist(token);

}, [token, loadWishlist]);

    const items = useShopCart(state => state.items);

    const count = items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const authenticated = Boolean(account && token);

    const links = [
    { name: 'Home', path: '/' },
    { name: 'Men', path: '/shop/men' },
    { name: 'Women', path: '/shop/women' },
    { name: 'Kids', path: '/shop/kids' },
    { name: 'Shoes', path: '/shop/shoes' },
    { name: 'Bags', path: '/shop/bags' },
    { name: 'Fashion', path: '/shop' },

    ...(authenticated
        ? [{ name: 'My Orders', path: '/shop/orders' }]
        : [])
];


    async function logout() {

        try {
            await customerSignOut();
            toast.success('Signed out successfully');
        } catch {
            toast.error('Signed out locally');
        } finally {
            setOpen(false);
            navigate('/');
        }

    }


    function navigation() {

        return links.map(link => (

            <NavLink
                key={link.path}
                to={link.path}
                end
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                    `text-sm font-medium transition-colors ${
                        isActive
                            ? 'text-black underline underline-offset-8'
                            : 'text-neutral-500 hover:text-black'
                    }`
                }
            >
                {link.name}
            </NavLink>

        ));

    }

function accountLinks() {

    return authenticated ? (

        <div className="flex items-center gap-4">

            {/* Customer profile */}

            <NavLink
                to="/shop/profile"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                    `flex items-center gap-3 transition-colors ${
                        isActive
                            ? 'text-black'
                            : 'text-neutral-600 hover:text-black'
                    }`
                }
            >

                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-neutral-100">

                    <UserRound size={20} />

                </div>

                <div className="min-w-0">

                    <p className="max-w-[9rem] truncate text-sm font-semibold">
                        {account.name}
                    </p>

                    <p className="text-xs text-neutral-500">
                        My Profile
                    </p>

                </div>

            </NavLink>


            {/* Sign out */}

            <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="
                    grid h-10 w-10 place-items-center
                    rounded-full text-neutral-500
                    transition-colors hover:bg-red-50
                    hover:text-red-600
                "
            >

                <LogOut size={20} />

            </button>

        </div>

    ) : (

        <>

            {/* Sign in */}

            <Link
                to="/shop/login"
                onClick={() => setOpen(false)}
                className="text-sm font-medium transition-colors hover:text-neutral-500"
            >

                Sign In

            </Link>


            {/* Register */}

            <Link
                to="/shop/register"
                onClick={() => setOpen(false)}
                className="
                    bg-black px-5 py-3 text-center
                    text-sm text-white transition-colors
                    hover:bg-neutral-800
                "
            >

                Register

            </Link>

        </>

    );

}

    return (

        <header className="sticky top-0 z-50 bg-white shadow-sm">

            <div className="bg-neutral-900 px-4 py-2 text-center text-[10px] tracking-widest text-white sm:text-xs">
                TIMELESS STYLE · DELIVERY & STORE PICKUP
            </div>

            <div className="flex h-20 w-full items-center justify-between gap-3 px-3 sm:px-5 lg:px-8">

                <Link to="/" onClick={() => setOpen(false)}>

                    <motion.div
                        whileHover={{ scale: 1.03 }}
                        className="text-lg font-black tracking-widest text-black sm:text-2xl"
                    >
                        SMARTPOS.
                        <span className="block text-[10px] font-normal tracking-[0.3em]">
                            FASHION
                        </span>
                    </motion.div>

                </Link>

                <nav className="hidden items-center gap-8 lg:flex">
                    {navigation()}
                </nav>

                <div className="flex items-center gap-4">

                    <div className="hidden items-center gap-5 lg:flex">
                        {accountLinks()}
                    </div>

                    <Link
                        to="/shop/cart"
                        onClick={() => setOpen(false)}
                        aria-label={`Shopping bag, ${count} items`}
                        className="relative"
                    >
                        <motion.div whileHover={{ y: -3 }}>
                            <ShoppingBag size={25} />
                        </motion.div>

                        {count > 0 && (
                            <motion.span
                                key={count}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-black px-1 text-xs text-white"
                            >
                                {count > 99 ? '99+' : count}
                            </motion.span>
                        )}
                    </Link>
                    <Link
    to="/shop/wishlist"

    onClick={() => setOpen(false)}

    aria-label={`Wishlist, ${wishlistCount} saved products`}

    className="relative"
>

    <motion.div whileHover={{ y: -3 }}>

        <Heart size={25} />

    </motion.div>

    {wishlistCount > 0 && (

        <motion.span
            key={wishlistCount}

            initial={{ scale: 0 }}

            animate={{ scale: 1 }}

            className="
                absolute -right-2 -top-2
                grid h-5 min-w-5 place-items-center
                rounded-full bg-rose-600
                px-1 text-xs text-white
            "
        >

            {wishlistCount > 99
                ? '99+'
                : wishlistCount}

        </motion.span>

    )}

</Link>
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        aria-expanded={open}
                        className="lg:hidden"
                    >
                        {open ? <X /> : <Menu />}
                    </button>

                </div>

            </div>

            <AnimatePresence>

                {open && (

                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden lg:hidden"
                    >

                        <div className="flex flex-col gap-6 border-t p-6">
                            {navigation()}

                            <div className="flex flex-col gap-4 border-t pt-5">
                                {accountLinks()}
                            </div>
                        </div>

                    </motion.div>

                )}

            </AnimatePresence>

        </header>

    );
}