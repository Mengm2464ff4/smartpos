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
    ArrowRight,
    ArrowLeft,
    Eye,
    EyeOff,
    UserRound,
    LockKeyhole,
    ShieldCheck,
    LoaderCircle,
    Info
} from 'lucide-react';

import {
    useAuth,
    isManager
} from '../../store/authStore';

import { login } from '../../services/authService';
import { ErrorMessage } from '../../components/ui';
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
`;


export default function Login() {

    const navigate = useNavigate();

    const user = useAuth(state => state.user);

    const reducedMotion = useReducedMotion();

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [visible, setVisible] = useState(false);
    const {
    busy,
    connecting,
    run
} = useLoginRequest();
    const [error, setError] = useState(null);


    if (user) {

        return (
            <Navigate
                to={isManager(user) ? '/dashboard' : '/pos'}
                replace
            />
        );

    }


   async function submit(event) {

    event.preventDefault();

    if (busy) return;


    setError(null);


    await run(

        async signal => {

            const currentUser = await login(

                username.trim(),

                password

            );


            if (signal.aborted) return;


            navigate(

                isManager(currentUser)

                    ? '/dashboard'

                    : '/pos',

                { replace: true }

            );

        },

        error => {

            setError(error);

        }

    );

}

    return (

        <motion.form
            onSubmit={submit}
            aria-busy={busy}
            initial={
                reducedMotion
                    ? false
                    : { opacity: 0, y: 20 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: reducedMotion ? 0 : 0.5
            }}
            className="mx-auto w-full max-w-md space-y-7"
        >

            {/* Header */}

            <div className="space-y-5">

                <motion.div
                    initial={
                        reducedMotion
                            ? false
                            : { scale: 0.85 }
                    }
                    animate={{ scale: 1 }}
                    className="
                        grid h-16 w-16 place-items-center
                        rounded-2xl bg-neutral-100
                        text-neutral-900
                    "
                >

                    <ShieldCheck
                        size={34}
                        strokeWidth={1.6}
                    />

                </motion.div>

                <div className="space-y-3">

                    <p className="text-xs tracking-[0.25em] text-neutral-500">
                        STAFF SIGN IN
                    </p>

                    <h1 className="text-4xl font-medium tracking-tight text-neutral-900">
                        Welcome back
                    </h1>

                    <p className="text-sm leading-relaxed text-neutral-500">
                        Sign in to your SmartPOS workspace.
                    </p>

                </div>

            </div>


            {/* Error message */}

            {error && (
                <ErrorMessage error={error} />
            )}


            {/* Username */}

            <div className="space-y-2">

                <label
                    htmlFor="staff-username"
                    className="text-sm font-medium text-neutral-800"
                >
                    Username
                </label>

                <div className="relative">

                    <UserRound
                        size={19}
                        className="
                            pointer-events-none absolute
                            left-4 top-1/2
                            -translate-y-1/2 text-neutral-400
                        "
                    />

                    <input
                        id="staff-username"
                        type="text"
                        autoComplete="username"
                        placeholder="Enter your username"
                        value={username}
                        onChange={event =>
                            setUsername(event.target.value)
                        }
                        disabled={busy}
                        required
                        className={inputClass}
                    />

                </div>

            </div>


            {/* Password */}

            <div className="space-y-2">

                <label
                    htmlFor="staff-password"
                    className="text-sm font-medium text-neutral-800"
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
                        id="staff-password"
                        type={visible ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={event =>
                            setPassword(event.target.value)
                        }
                        disabled={busy}
                        required
                        className={inputClass}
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
                        disabled={busy}
                        className="
                            absolute right-3 top-1/2
                            grid h-9 w-9 -translate-y-1/2
                            place-items-center rounded-lg
                            text-neutral-500 transition-colors
                            hover:bg-neutral-100
                            hover:text-black
                        "
                    >

                        {visible
                            ? <EyeOff size={19} />
                            : <Eye size={19} />
                        }

                    </button>

                </div>

            </div>


            {/* Sign in button */}

            <motion.button
                type="submit"
                disabled={busy}
                whileHover={
                    reducedMotion || busy
                        ? undefined
                        : { y: -2 }
                }
                whileTap={
                    reducedMotion || busy
                        ? undefined
                        : { scale: 0.98 }
                }
                className="
                    flex w-full items-center justify-center
                    gap-3 rounded-lg bg-black px-5 py-4
                    text-sm font-medium text-white
                    transition-colors duration-300
                    hover:bg-neutral-800
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
            >

                {busy ? (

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


            {/* Information */}

            <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-4">

                <Info
                    size={18}
                    className="mt-0.5 shrink-0 text-neutral-500"
                />

                <p className="text-xs leading-relaxed text-neutral-500">
                    Sign in with your authorized staff account.
                    Contact your administrator for assistance.
                </p>

            </div>


            {/* Back to customer website */}

            <div className="border-t border-neutral-200 pt-6">

                <Link
                    to="/"
                    className="
                        flex items-center justify-center
                        gap-2 text-sm font-medium
                        text-neutral-600 transition-colors
                        hover:text-black
                    "
                >

                    <ArrowLeft size={16} />

                    Return to customer store

                </Link>

            </div>

        </motion.form>

    );

}