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
    LockKeyhole,
    ShieldCheck,
    Eye,
    EyeOff,
    ArrowLeft,
    LoaderCircle,
    Info
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useShop } from '../../store/shopStore';

import {
    changeCustomerPassword
} from '../../services/shopService';


// Reusable password input

function PasswordField({
    id,
    label,
    value,
    onChange,
    autoComplete,
    minLength,
    disabled
}) {

    const [visible, setVisible] = useState(false);

    return (

        <div className="space-y-3">

            <label
                htmlFor={id}
                className="block text-sm font-medium"
            >

                {label}

            </label>

            <div className="relative">

                <LockKeyhole
                    size={18}
                    className="
                        pointer-events-none absolute
                        left-4 top-1/2
                        -translate-y-1/2 text-neutral-400
                    "
                />

                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={event =>
                        onChange(event.target.value)
                    }
                    autoComplete={autoComplete}
                    minLength={minLength}
                    maxLength={128}
                    disabled={disabled}
                    required
                    className="
                        w-full rounded-lg border
                        border-neutral-300 bg-white
                        py-3.5 pl-12 pr-12
                        text-sm outline-none
                        transition-colors focus:border-black
                        disabled:opacity-50
                    "
                />

                <button
                    type="button"
                    onClick={() =>
                        setVisible(value => !value)
                    }
                    aria-label={
                        visible
                            ? 'Hide password'
                            : 'Show password'
                    }
                    className="
                        absolute right-3 top-1/2
                        grid h-9 w-9 -translate-y-1/2
                        place-items-center rounded-lg
                        text-neutral-500
                        hover:bg-neutral-100
                    "
                >

                    {visible
                        ? <EyeOff size={18} />
                        : <Eye size={18} />
                    }

                </button>

            </div>

        </div>

    );

}


// Change password page

export default function ChangePassword() {

    const navigate = useNavigate();

    const token = useShop(state => state.token);

    const reducedMotion = useReducedMotion();

    const [currentPassword, setCurrentPassword] =
        useState('');

    const [newPassword, setNewPassword] =
        useState('');

    const [confirmPassword, setConfirmPassword] =
        useState('');

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState('');


    if (!token) {

        return (
            <Navigate
                to="/shop/login"
                replace
            />
        );

    }


    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setError('');


        if (newPassword !== confirmPassword) {

            setError('Passwords do not match.');

            return;

        }


        if (currentPassword === newPassword) {

            setError('Choose a different password.');

            return;

        }


        setLoading(true);

        try {

            await changeCustomerPassword(
                token,
                {
                    current_password: currentPassword,

                    new_password: newPassword,

                    confirm_password: confirmPassword
                }
            );


            // Clear password fields

            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');


            // Sign out this customer locally

            if (useShop.getState().token === token) {

                useShop.setState({

                    token: null,

                    account: null

                });

                toast.success(
                    'Password changed. Please sign in again.'
                );

                navigate(
                    '/shop/login',
                    { replace: true }
                );

            }

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }


    return (

        <section className="mx-auto max-w-3xl px-4 py-12 md:px-8">

            {/* Back to profile */}

            <Link
                to="/shop/profile"
                className="
                    mb-8 inline-flex items-center gap-2
                    text-sm text-neutral-500
                    transition-colors hover:text-black
                "
            >

                <ArrowLeft size={18} />

                Back to My Profile

            </Link>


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
                    duration: reducedMotion ? 0 : 0.4
                }}
                className="
                    rounded-2xl border border-neutral-200
                    bg-white p-6 shadow-sm md:p-10
                "
            >

                {/* Header */}

                <div className="mb-8 space-y-4">

                    <div className="grid h-16 w-16 place-items-center rounded-2xl bg-neutral-100">

                        <ShieldCheck
                            size={32}
                            strokeWidth={1.6}
                        />

                    </div>

                    <h1 className="text-3xl font-medium">

                        Account Security

                    </h1>

                    <p className="text-sm text-neutral-500">

                        Update your password to keep your account secure.

                    </p>

                </div>


                {/* Error message */}

                {error && (

                    <div
                        role="alert"
                        className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >

                        {error}

                    </div>

                )}


                <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                >

                    <PasswordField
                        id="current-password"
                        label="Current password"
                        value={currentPassword}
                        onChange={setCurrentPassword}
                        autoComplete="current-password"
                        disabled={loading}
                    />

                    <PasswordField
                        id="new-password"
                        label="New password"
                        value={newPassword}
                        onChange={setNewPassword}
                        autoComplete="new-password"
                        minLength={8}
                        disabled={loading}
                    />

                    <PasswordField
                        id="confirm-password"
                        label="Confirm new password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        autoComplete="new-password"
                        minLength={8}
                        disabled={loading}
                    />


                    {/* Information */}

                    <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-4">

                        <Info
                            size={18}
                            className="shrink-0 text-neutral-500"
                        />

                        <p className="text-xs leading-relaxed text-neutral-500">

                            Use at least 8 characters.
                            After changing your password, you will
                            be signed out of your account on all devices.

                        </p>

                    </div>


                    {/* Forgot current password */}

                    <Link
                        to="/shop/forgot-password"
                        className="block text-sm text-neutral-500 underline hover:text-black"
                    >

                        Forgot your current password?

                    </Link>


                    {/* Submit button */}

                    <motion.button
                        type="submit"
                        disabled={loading}
                        whileTap={
                            reducedMotion || loading
                                ? undefined
                                : { scale: 0.98 }
                        }
                        className="
                            flex w-full items-center justify-center
                            gap-3 rounded-lg bg-black px-6 py-4
                            text-sm font-medium text-white
                            transition-colors hover:bg-neutral-800
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >

                        {loading ? (

                            <>
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />

                                Changing password...
                            </>

                        ) : (

                            <>
                                <ShieldCheck size={18} />

                                Change password
                            </>

                        )}

                    </motion.button>

                </form>

            </motion.div>

        </section>

    );

}