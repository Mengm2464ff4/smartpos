import { useState } from 'react';

import {
    Link,
    useLocation
} from 'react-router-dom';

import { motion } from 'framer-motion';

import {
    LockKeyhole,
    LoaderCircle,
    CheckCircle2,
    Eye,
    EyeOff
} from 'lucide-react';

import OTPInput from '../../components/shop/OTPInput';

import {
    resetCustomerPassword
} from '../../services/shopService';


const inputClass = `
    w-full rounded-lg border border-neutral-300
    px-4 py-3 outline-none focus:border-black
`;

const buttonClass = `
    flex w-full items-center justify-center gap-3
    rounded-lg bg-black px-5 py-4 text-sm
    font-medium text-white hover:bg-neutral-800
    disabled:opacity-50
`;


export default function ResetPassword() {

    const location = useLocation();

    const [email, setEmail] = useState(
        location.state?.email || ''
    );

    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);


    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setError('');

        if (code.length !== 6) {

            setError('Enter a valid 6-digit code.');

            return;
        }

        if (password !== confirmPassword) {

            setError('Passwords do not match.');

            return;
        }

        setLoading(true);

        try {

            await resetCustomerPassword({

                email: email.trim().toLowerCase(),

                code,

                password

            });

            setCode('');
            setPassword('');
            setConfirmPassword('');

            setSuccess(true);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }
    }


    return (

        <main className="flex min-h-[80vh] items-center justify-center bg-neutral-50 px-4 py-12">

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm sm:p-10"
            >

                {success ? (

                    <div className="space-y-6 text-center">

                        <CheckCircle2
                            size={64}
                            className="mx-auto text-green-600"
                        />

                        <h1 className="text-3xl font-medium">
                            Password updated!
                        </h1>

                        <p className="text-sm text-neutral-500">
                            Your password has been reset successfully.
                            Sign in using your new password.
                        </p>

                        <Link
                            to="/shop/login"
                            className={buttonClass}
                        >
                            Sign in
                        </Link>

                    </div>

                ) : (

                    <>

                        <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-neutral-100">

                            <LockKeyhole size={30} />

                        </div>

                        <h1 className="text-3xl font-medium">
                            Reset your password
                        </h1>

                        <p className="mb-8 mt-3 text-sm text-neutral-500">

                            If your account is eligible, you will receive
                            a password reset code in your email.

                        </p>

                        {error && (

                            <p
                                role="alert"
                                className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                            >
                                {error}
                            </p>

                        )}

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5"
                        >

                            {/* Email */}

                            <div className="space-y-2">

                                <label
                                    htmlFor="customer-email"
                                    className="text-sm font-medium"
                                >
                                    Email address
                                </label>

                                <input
                                    id="customer-email"
                                    type="email"
                                    value={email}
                                    onChange={event =>
                                        setEmail(event.target.value)
                                    }
                                    required
                                    disabled={loading}
                                    className={inputClass}
                                />

                            </div>


                            {/* OTP */}

                            <OTPInput
                                value={code}
                                onChange={setCode}
                                disabled={loading}
                            />


                            {/* New password */}

                            <div className="space-y-2">

                                <label
                                    htmlFor="new-password"
                                    className="text-sm font-medium"
                                >
                                    New password
                                </label>

                                <div className="relative">

                                    <input
                                        id="new-password"
                                        type={
                                            showPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        autoComplete="new-password"
                                        value={password}
                                        onChange={event =>
                                            setPassword(event.target.value)
                                        }
                                        minLength={8}
                                        maxLength={128}
                                        required
                                        disabled={loading}
                                        className={`${inputClass} pr-12`}
                                    />

                                    <button
                                        type="button"
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
                                    >

                                        {showPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />
                                        }

                                    </button>

                                </div>

                            </div>


                            {/* Confirm password */}

                            <div className="space-y-2">

                                <label
                                    htmlFor="confirm-password"
                                    className="text-sm font-medium"
                                >
                                    Confirm password
                                </label>

                                <input
                                    id="confirm-password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={event =>
                                        setConfirmPassword(
                                            event.target.value
                                        )
                                    }
                                    required
                                    disabled={loading}
                                    className={inputClass}
                                />

                            </div>

                            <button
                                type="submit"
                                disabled={
                                    loading || code.length !== 6
                                }
                                className={buttonClass}
                            >

                                {loading ? (

                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />

                                ) : (

                                    'Reset password'

                                )}

                            </button>

                        </form>

                        <Link
                            to="/shop/forgot-password"
                            className="mt-6 block text-center text-sm underline"
                        >
                            Request a new code
                        </Link>

                    </>

                )}

            </motion.div>

        </main>

    );
}