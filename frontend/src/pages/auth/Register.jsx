import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import VerifyEmail from './VerifyEmail';

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from 'framer-motion';

import {
    Mail,
    UserRound,
    ArrowRight,
    LoaderCircle,
    CheckCircle2
} from 'lucide-react';


import {
    sendRegistrationOTP,
    verifyRegistrationOTP,
    registerVerifiedCustomer
} from '../../services/shopService';


const inputClass = `
    w-full rounded-lg border border-neutral-300
    px-4 py-3 outline-none transition-colors
    focus:border-black disabled:opacity-50
`;

const buttonClass = `
    flex w-full items-center justify-center gap-3
    rounded-lg bg-black px-5 py-4
    text-sm font-medium text-white
    transition-colors hover:bg-neutral-800
    disabled:cursor-not-allowed disabled:opacity-50
`;


export default function Register() {

    const [step, setStep] = useState(1);

    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');

    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [registrationToken, setRegistrationToken] =
        useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [resendAt, setResendAt] = useState(0);
    const [seconds, setSeconds] = useState(0);

    const reducedMotion = useReducedMotion();


    // Resend countdown

    useEffect(() => {

        if (step !== 2) return;

        function updateCountdown() {

            setSeconds(
                Math.max(
                    0,
                    Math.ceil((resendAt - Date.now()) / 1000)
                )
            );

        }

        updateCountdown();

        const timer = setInterval(
            updateCountdown,
            1000
        );

        return () => clearInterval(timer);

    }, [resendAt, step]);


    // Send verification code

    async function handleSendOTP(event) {

        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setError('');

        try {

            const cleanEmail = email.trim().toLowerCase();

            const result = await sendRegistrationOTP(
                cleanEmail
            );

            setEmail(cleanEmail);
            setCode('');
            setRegistrationToken('');

            setResendAt(
                Date.now() +
                (result.resend_after || 60) * 1000
            );

            setStep(2);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }
    }


    // Verify OTP

    async function handleVerifyOTP(event) {

        event.preventDefault();

        if (loading || code.length !== 6) return;

        setLoading(true);
        setError('');

        try {

            const result = await verifyRegistrationOTP(
                email,
                code
            );

            setRegistrationToken(
                result.registration_token
            );

            setCode('');
            setStep(3);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }
    }


    // Create customer account

    async function handleRegister(event) {

        event.preventDefault();

        if (loading) return;

        setError('');

        if (password !== confirmPassword) {

            setError('Passwords do not match.');

            return;
        }

        if (!registrationToken) {

            setError('Please verify your email again.');

            return;
        }

        setLoading(true);

        try {

            await registerVerifiedCustomer({

                name: name.trim(),

                email,

                password,

                registration_token: registrationToken

            });

            setRegistrationToken('');
            setPassword('');
            setConfirmPassword('');

            setStep(4);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }
    }


    // Restart verification

    function restartVerification() {

        setStep(1);
        setCode('');
        setRegistrationToken('');
        setPassword('');
        setConfirmPassword('');
        setError('');

    }


    return (

        <main className="flex min-h-[80vh] items-center justify-center bg-neutral-50 px-4 py-12">

            <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10">

                {step < 4 && (

                    <div className="mb-8 space-y-3">

                        <p className="text-xs font-medium tracking-widest text-neutral-500">
                            STEP {step} OF 3
                        </p>

                        <div className="flex gap-2">

                            {[1, 2, 3].map(item => (

                                <div
                                    key={item}
                                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                                        step >= item
                                            ? 'bg-black'
                                            : 'bg-neutral-200'
                                    }`}
                                />

                            ))}

                        </div>

                    </div>

                )}


                {error && (

                    <p
                        role="alert"
                        className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >
                        {error}
                    </p>

                )}


                <AnimatePresence mode="wait">

                    <motion.div
                        key={step}
                        initial={
                            reducedMotion
                                ? false
                                : { opacity: 0, y: 15 }
                        }
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        exit={{ opacity: 0 }}
                        transition={{
                            duration: reducedMotion ? 0 : 0.3
                        }}
                    >

                        {/* STEP 1: EMAIL */}

                        {step === 1 && (

                            <form
                                onSubmit={handleSendOTP}
                                className="space-y-6"
                            >

                                <Mail size={32} />

                                <div className="space-y-2">

                                    <h1 className="text-3xl font-medium">
                                        Create your account
                                    </h1>

                                    <p className="text-sm text-neutral-500">
                                        Enter your email address to get started.
                                    </p>

                                </div>

                                <div className="space-y-2">

                                    <label
                                        htmlFor="register-email"
                                        className="text-sm font-medium"
                                    >
                                        Email address
                                    </label>

                                    <input
                                        id="register-email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={event =>
                                            setEmail(event.target.value)
                                        }
                                        placeholder="you@example.com"
                                        disabled={loading}
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={buttonClass}
                                >

                                    {loading ? (
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <>
                                            Send verification code
                                            <ArrowRight size={18} />
                                        </>
                                    )}

                                </button>

                            </form>

                        )}


                        {/* STEP 2: VERIFY EMAIL */}

                      {step === 2 && (

                         <VerifyEmail
                         code={code}
                         email={email}
                         loading={loading}
                         onCodeChange={setCode}
                         onVerify={handleVerifyOTP}
                         seconds={seconds}
                         onChangeEmail={restartVerification}
                         onResend={handleSendOTP}
                         
                         />
                        )}


                        {/* STEP 3: ACCOUNT INFORMATION */}

                        {step === 3 && (

                            <form
                                onSubmit={handleRegister}
                                className="space-y-5"
                            >

                                <UserRound size={32} />

                                <h1 className="text-3xl font-medium">
                                    Complete your account
                                </h1>

                                <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">

                                    <CheckCircle2
                                        size={18}
                                        className="shrink-0"
                                    />

                                    <span className="break-all">
                                        {email}
                                    </span>

                                </div>

                                <div className="space-y-2">

                                    <label
                                        htmlFor="register-name"
                                        className="text-sm font-medium"
                                    >
                                        Full name
                                    </label>

                                    <input
                                        id="register-name"
                                        value={name}
                                        onChange={event =>
                                            setName(event.target.value)
                                        }
                                        placeholder="Your full name"
                                        autoComplete="name"
                                        maxLength={160}
                                        disabled={loading}
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                <div className="space-y-2">

                                    <label
                                        htmlFor="register-password"
                                        className="text-sm font-medium"
                                    >
                                        Password
                                    </label>

                                    <input
                                        id="register-password"
                                        type="password"
                                        autoComplete="new-password"
                                        value={password}
                                        onChange={event =>
                                            setPassword(event.target.value)
                                        }
                                        minLength={8}
                                        maxLength={128}
                                        disabled={loading}
                                        required
                                        className={inputClass}
                                    />

                                    <p className="text-xs text-neutral-500">
                                        Use at least 8 characters.
                                    </p>

                                </div>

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
                                        disabled={loading}
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={buttonClass}
                                >

                                    {loading ? (
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        'Create account'
                                    )}

                                </button>

                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={restartVerification}
                                    className="w-full text-sm text-neutral-500 underline"
                                >
                                    Verify email again
                                </button>

                            </form>

                        )}


                        {/* STEP 4: SUCCESS */}

                        {step === 4 && (

                            <div className="space-y-6 text-center">

                                <CheckCircle2
                                    size={64}
                                    className="mx-auto text-green-600"
                                />

                                <h1 className="text-3xl font-medium">
                                    Account created!
                                </h1>

                                <p className="text-sm leading-relaxed text-neutral-500">

                                    Welcome to SmartPOS Fashion.
                                    Your email has been verified successfully.
                                    You can now sign in.

                                </p>

                                <Link
                                    to="/shop/login"
                                    className={buttonClass}
                                >
                                    Sign in
                                    <ArrowRight size={18} />
                                </Link>

                            </div>

                        )}

                    </motion.div>

                </AnimatePresence>


                {step < 4 && (

                    <p className="mt-8 text-center text-sm text-neutral-500">

                        Already have an account?

                        <Link
                            to="/shop/login"
                            className="ml-2 font-medium text-black underline"
                        >
                            Sign in
                        </Link>

                    </p>

                )}

            </div>

        </main>

    );
}