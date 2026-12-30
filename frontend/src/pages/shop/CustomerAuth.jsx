import { useState } from 'react';

import {
    Link,
    Navigate,
    useNavigate
} from 'react-router-dom';

import {
    motion,
    useReducedMotion
} from 'framer-motion';

import {
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    LoaderCircle
} from 'lucide-react';

import toast from 'react-hot-toast';

import { customerSignIn } from '../../services/shopService';
import { errorText } from '../../services/api';
import { useShop } from '../../store/shopStore';
import useLoginRequest from '../../hooks/useLoginRequest';

const inputClass = `
    w-full rounded-lg border border-neutral-300
    bg-white py-3.5 pl-12 pr-12
    text-sm text-neutral-900 outline-none
    transition-all duration-300
    placeholder:text-neutral-400
    focus:border-black focus:ring-4
    focus:ring-neutral-100
    disabled:opacity-50
    autofill:shadow-[inset_0_0_0_1000px_white]
`;


export default function CustomerAuth() {

    const navigate = useNavigate();

    const reducedMotion = useReducedMotion();

    const token = useShop(state => state.token);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [showPassword, setShowPassword] = useState(false);

    const {
    busy: loading,
    connecting,
    run
} = useLoginRequest();

    const [error, setError] = useState('');


    if (token) {

        return <Navigate to="/shop" replace />;

    }


    async function handleSubmit(event) {

    event.preventDefault();

    if (loading) return;


    setError('');


    await run(

        async signal => {

            const account = await customerSignIn(

                'login',

                {
                    email: email.trim().toLowerCase(),
                    password
                }

            );


            if (signal.aborted) return;


            toast.success(
                `Welcome, ${account.name}!`
            );


            navigate('/shop', { replace: true });

        },

        error => {

            setError(errorText(error));

        }

    );

}

    return (

        <section className="flex min-h-[80vh] items-center justify-center bg-neutral-50 px-4 py-12">

            <motion.div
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
                className="
                    w-full max-w-md rounded-2xl
                    border border-neutral-200
                    bg-white p-6 shadow-sm sm:p-10
                "
            >

                {/* Login header */}

                <div className="mb-8 space-y-5">

                    <div className="grid h-16 w-16 place-items-center rounded-2xl bg-neutral-100 text-black">

                        <LockKeyhole
                            size={30}
                            strokeWidth={1.6}
                        />

                    </div>

                    <div className="space-y-3">

                        <h1 className="text-4xl font-medium tracking-tight text-neutral-900">

                            Welcome back

                        </h1>

                        <p className="text-sm leading-relaxed text-neutral-500">

                            Sign in to your SmartPOS Fashion account.

                        </p>

                    </div>

                </div>


                {/* Error message */}

                {error && (

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        role="alert"
                        className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >

                        {error}

                    </motion.div>

                )}


                <form
                    onSubmit={handleSubmit}
                    aria-busy={loading}
                    className="space-y-6"
                >

                    {/* Email address */}

                    <div className="space-y-2">

                        <label
                            htmlFor="customer-email"
                            className="block text-sm font-medium text-neutral-800"
                        >

                            Email address

                        </label>

                        <div className="relative">

                            <Mail
                                size={19}
                                className="
                                    pointer-events-none absolute
                                    left-4 top-1/2
                                    -translate-y-1/2 text-neutral-400
                                "
                            />

                            <input
                                id="customer-email"
                                type="email"
                                value={email}
                                autoComplete="section-customer email"
                                placeholder="you@example.com"
                                onChange={event =>
                                    setEmail(event.target.value)
                                }
                                disabled={loading}
                                required
                                className={inputClass}
                            />

                        </div>

                    </div>


                    {/* Password */}

                    <div className="space-y-2">

                        <label
                            htmlFor="customer-password"
                            className="block text-sm font-medium text-neutral-800"
                        >

                            Password

                        </label>

                        <div className="relative">

                            <LockKeyhole
                                size={19}
                                className="
                                    pointer-events-none absolute
                                    left-4 top-1/2
                                    -translate-y-1/2 text-neutral-400
                                "
                            />

                            <input
                                id="customer-password"
                                type={
                                    showPassword
                                        ? 'text'
                                        : 'password'
                                }
                                value={password}
                                autoComplete="section-customer current-password"
                                placeholder="Enter your password"
                                onChange={event =>
                                    setPassword(event.target.value)
                                }
                                disabled={loading}
                                required
                                className={inputClass}
                            />

                            <button
                                type="button"
                                aria-label={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                                onClick={() =>
                                    setShowPassword(value => !value)
                                }
                                className="
                                    absolute right-3 top-1/2
                                    grid h-9 w-9 -translate-y-1/2
                                    place-items-center rounded-lg
                                    text-neutral-500
                                    transition-colors
                                    hover:bg-neutral-100
                                    hover:text-black
                                "
                            >

                                {showPassword
                                    ? <EyeOff size={19} />
                                    : <Eye size={19} />
                                }

                            </button>

                        </div>

                    </div>


                    {/* Forgot password */}

                    <div className="flex justify-end">

                        <Link
                            to="/shop/forgot-password"
                            className="
                                text-sm text-neutral-500
                                transition-colors
                                hover:text-black hover:underline
                            "
                        >

                            Forgot password?

                        </Link>

                    </div>


                    {/* Sign in button */}

                    <motion.button
                        type="submit"
                        disabled={loading}
                        whileHover={
                            reducedMotion || loading
                                ? undefined
                                : { y: -2 }
                        }
                        whileTap={
                            reducedMotion || loading
                                ? undefined
                                : { scale: 0.98 }
                        }
                        className="
                            flex w-full items-center
                            justify-center gap-3 rounded-lg
                            !bg-black px-5 py-4
                            text-sm font-medium !text-white
                            transition-colors
                            hover:!bg-neutral-800
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >

                        {loading ? (

                            <>

                                <LoaderCircle
                                    size={19}
                                    className="animate-spin"
                                />

                                {connecting
                                ? 'Connecting to SmartPOS...'
                                : 'Signing in...'}

                            </>

                        ) : (

                            <>

                                Sign in

                                <ArrowRight size={18} />

                            </>

                        )}

                    </motion.button>

                </form>


                {/* Register link */}

                <div className="mt-8 border-t border-neutral-200 pt-6">

                    <p className="text-center text-sm text-neutral-500">

                        Don't have an account?

                        <Link
                            to="/shop/register"
                            className="ml-2 font-semibold text-black underline"
                        >

                            Register

                        </Link>

                    </p>

                </div>

            </motion.div>

        </section>

    );

}