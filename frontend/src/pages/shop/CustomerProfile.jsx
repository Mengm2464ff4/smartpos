import { useEffect, useState } from 'react';

import {
    Link,
    Navigate
} from 'react-router-dom';

import {
    motion,
    useReducedMotion
} from 'framer-motion';

import {
    UserRound,
    Mail,
    ShieldCheck,
    Package,
    ArrowUpRight,
    LoaderCircle,
    Save,
    LockKeyhole,
    MapPin,
    Heart
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useShop } from '../../store/shopStore';

import {
    getCustomerProfile,
    updateCustomerProfile
} from '../../services/shopService';

const inputClass = `
    w-full rounded-lg border border-neutral-300
    px-4 py-3.5 text-sm outline-none
    transition-colors focus:border-black
    disabled:opacity-50
`;


export default function CustomerProfile() {

    const token = useShop(state => state.token);

    const reducedMotion = useReducedMotion();

    const [profile, setProfile] = useState(null);
    const [name, setName] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState('');


    // Load customer information

    useEffect(() => {

    if (!token) return;

    const controller = new AbortController();

    setLoading(true);
    setError('');

    getCustomerProfile(
        token,
        controller.signal
    )
        .then(data => {

            if (controller.signal.aborted) return;

            setProfile(data);
            setName(data.name);

            // Synchronize customer information

            const current = useShop.getState();

            if (current.token === token) {

                useShop.setState({

                    account: {
                        ...current.account,
                        ...data
                    }

                });

            }

        })
        .catch(error => {

            if (error.name !== 'AbortError') {

                setError(error.message);

            }

        })
        .finally(() => {

            if (!controller.signal.aborted) {

                setLoading(false);

            }

        });

    return () => controller.abort();

}, [token]);

    // Require customer login

    if (!token) {

        return (
            <Navigate
                to="/shop/login"
                replace
            />
        );

    }


    // Update customer information

   async function handleSubmit(event) {

    event.preventDefault();

    if (saving || !name.trim()) return;

    setSaving(true);
    setError('');

    try {

        const updated = await updateCustomerProfile(
            token,
            {
                name: name.trim()
            }
        );

        setProfile(updated);
        setName(updated.name);


        // Synchronize the navbar

        const current = useShop.getState();

        if (current.token === token) {

            useShop.setState({

                account: {
                    ...current.account,
                    ...updated
                }

            });

        }

        toast.success(
            'Profile updated successfully.'
        );

    } catch (error) {

        setError(error.message);

    } finally {

        setSaving(false);

    }

}

    // Loading state

    if (loading) {

        return (

            <div className="flex min-h-[50vh] items-center justify-center">

                <LoaderCircle
                    size={32}
                    className="animate-spin"
                />

            </div>

        );

    }


    // Failed to load account

    if (!profile) {

        return (

            <section className="space-y-4 py-20 text-center">

                <h2 className="text-2xl font-medium">
                    Unable to load your profile
                </h2>

                <p className="text-sm text-red-600">
                    {error}
                </p>

                <Link
                    to="/shop"
                    className="text-sm underline"
                >
                    Return to shop
                </Link>

            </section>

        );

    }


    return (

        <motion.section

            initial={
                reducedMotion
                    ? false
                    : { opacity: 0, y: 20 }
            }

            animate={{
                opacity: 1,
                y: 0
            }}

            transition={{
                duration: reducedMotion ? 0 : 0.5
            }}

            className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-8"

        >

            {/* Page header */}

            <div className="space-y-3">

                <h1 className="text-4xl font-medium tracking-tight md:text-5xl">
                    My Account
                </h1>

                <p className="text-sm text-neutral-500">
                    Manage your personal information.
                </p>

            </div>


            <div className="grid items-start gap-8 lg:grid-cols-[300px_1fr]">

                {/* Profile sidebar */}

                <aside className="rounded-2xl border border-neutral-200 bg-white p-6">

                    <div className="space-y-4">

                        <div className="grid h-20 w-20 place-items-center rounded-full bg-neutral-100">

                            <UserRound
                                size={36}
                                strokeWidth={1.5}
                            />

                        </div>

                        <h2 className="break-words text-xl font-semibold">
                            {profile.name}
                        </h2>

                        <p className="break-all text-sm text-neutral-500">
                            {profile.email}
                        </p>

                        <div
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs ${
                                profile.email_verified_at
                                    ? 'bg-green-50 text-green-700'
                                    : 'bg-neutral-100 text-neutral-600'
                            }`}
                        >

                            <ShieldCheck size={15} />

                            {profile.email_verified_at
                                ? 'Email verified'
                                : 'Email not verified'
                            }

                        </div>

                    </div>


                    {/* Account navigation */}

                    <div className="mt-8 space-y-3 border-t border-neutral-200 pt-6">

                        <div className="flex items-center gap-3 rounded-lg bg-black px-4 py-3 text-sm text-white">

                            <UserRound size={18} />

                            My Profile

                        </div>

                        <Link
                            to="/shop/orders"
                            className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm hover:bg-neutral-100"
                        >

                            <Package size={18} />

                            My Orders

                        </Link>
                    <Link
                        to="/shop/wishlist"
                         className="
        flex items-center gap-3
        rounded-lg px-4 py-3
        text-sm font-medium text-neutral-600
        transition-colors
        hover:bg-neutral-100 hover:text-black
    "
                    >

                    <Heart size={19} />

                     My Wishlist

                </Link>

                <Link
                    to="/shop/addresses"
                  className="
        flex items-center gap-3 rounded-lg
        px-4 py-3 text-sm font-medium
        text-neutral-600 hover:bg-neutral-100
        hover:text-black
    "
                >

                <MapPin size={19} />

            My Addresses

                </Link>

                <Link
                    to="/shop"
                     className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm hover:bg-neutral-100"
                        >

                            <ArrowUpRight size={18} />

                            Continue Shopping

                        </Link>
                       <Link
                     to="/shop/change-password"
                     className="
        flex items-center gap-3
        rounded-lg px-4 py-3
        text-sm font-medium text-neutral-600
        transition-colors
        hover:bg-neutral-100 hover:text-black
    "
                >
                 <LockKeyhole size={19} />

                    Change Password
                </Link>
                    </div>

                </aside>


                {/* Personal information */}

                <div className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-10">

                    <div className="mb-8 space-y-2">

                        <h2 className="text-2xl font-medium">
                            Personal information
                        </h2>

                        <p className="text-sm text-neutral-500">
                            View and update your account details.
                        </p>

                    </div>


                    {error && (

                        <div
                            role="alert"
                            className="mb-6 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                        >
                            {error}
                        </div>

                    )}


                    <form
                        onSubmit={handleSubmit}
                        className="space-y-7"
                    >

                        {/* Full name */}

                        <div className="space-y-3">

                            <label
                                htmlFor="profile-name"
                                className="block text-sm font-medium"
                            >

                                Full name

                            </label>

                            <input
                                id="profile-name"
                                type="text"
                                value={name}
                                autoComplete="name"
                                maxLength={160}
                                onChange={event =>
                                    setName(event.target.value)
                                }
                                required
                                disabled={saving}
                                className={inputClass}
                            />

                        </div>


                        {/* Email address */}

                        <div className="space-y-3">

                            <label
                                htmlFor="profile-email"
                                className="block text-sm font-medium"
                            >
                                Email address
                            </label>

                            <div className="relative">

                                <Mail
                                    size={18}
                                    className="
                                        pointer-events-none absolute
                                        left-4 top-1/2
                                        -translate-y-1/2
                                        text-neutral-400
                                    "
                                />

                                <input
                                    id="profile-email"
                                    type="email"
                                    value={profile.email}
                                    readOnly
                                    className="
                                        w-full rounded-lg
                                        border border-neutral-200
                                        bg-neutral-50 py-3.5
                                        pl-12 pr-4
                                        text-sm text-neutral-500
                                    "
                                />

                            </div>

                            <p className="text-xs text-neutral-500">

                                Your email address cannot be changed here.

                            </p>

                        </div>


                        {/* Save */}

                        <div className="border-t border-neutral-200 pt-6">

                            <button

                                type="submit"

                                disabled={
                                    saving ||
                                    !name.trim() ||
                                    name.trim() === profile.name
                                }

                                className="
                                    flex w-full items-center
                                    justify-center gap-3
                                    rounded-lg bg-black px-7 py-4
                                    text-sm font-medium text-white
                                    hover:bg-neutral-800
                                    disabled:cursor-not-allowed
                                    disabled:opacity-40
                                    sm:w-auto
                                "

                            >

                                {saving ? (

                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />

                                        Saving...
                                    </>

                                ) : (

                                    <>
                                        <Save size={18} />

                                        Save changes
                                    </>

                                )}

                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </motion.section>

    );

}