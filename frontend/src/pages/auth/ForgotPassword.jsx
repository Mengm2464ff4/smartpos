import { useState } from 'react';

import {
    Link,
    useNavigate
} from 'react-router-dom';

import { motion } from 'framer-motion';

import {
    Mail,
    ArrowLeft,
    LoaderCircle
} from 'lucide-react';

import {
    requestPasswordReset
} from '../../services/shopService';


export default function ForgotPassword() {

    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');


    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setError('');

        try {

            const cleanEmail = email.trim().toLowerCase();

            await requestPasswordReset(cleanEmail);

            navigate('/shop/reset-password', {

                state: {
                    email: cleanEmail
                }

            });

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

                <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-neutral-100">

                    <Mail size={30} />

                </div>

                <h1 className="text-3xl font-medium">
                    Forgot your password?
                </h1>

                <p className="mb-8 mt-3 text-sm leading-relaxed text-neutral-500">
                    Enter your email address to request a password reset code.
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
                    className="space-y-6"
                >

                    <div className="space-y-2">

                        <label
                            htmlFor="reset-email"
                            className="text-sm font-medium"
                        >
                            Email address
                        </label>

                        <input
                            id="reset-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                            placeholder="you@example.com"
                            required
                            disabled={loading}
                            className="w-full rounded-lg border border-neutral-300 px-4 py-3 outline-none focus:border-black"
                        />

                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-3 rounded-lg bg-black px-5 py-4 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                    >

                        {loading ? (

                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                            />

                        ) : (

                            'Send reset code'

                        )}

                    </button>

                </form>

                <Link
                    to="/shop/login"
                    className="mt-8 flex items-center justify-center gap-2 text-sm text-neutral-600 hover:text-black"
                >

                    <ArrowLeft size={16} />

                    Back to sign in

                </Link>

            </motion.div>

        </main>

    );
}