import {
    ShieldCheck,
    LoaderCircle
} from 'lucide-react';

import OTPInput from '../../components/shop/OTPInput';


export default function VerifyEmail({
    email,
    code,
    onCodeChange,
    loading,
    seconds,
    onVerify,
    onResend,
    onChangeEmail
}) {

    return (

        <form
            onSubmit={onVerify}
            className="space-y-6"
        >

            <div className="grid h-16 w-16 place-items-center rounded-full bg-neutral-100">

                <ShieldCheck size={32} />

            </div>

            <div className="space-y-2">

                <h1 className="text-3xl font-medium">
                    Verify your email
                </h1>

                <p className="break-all text-sm text-neutral-500">
                    We sent a verification code to {email}.
                </p>

            </div>

            <OTPInput
                value={code}
                onChange={onCodeChange}
                disabled={loading}
            />

            <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="
                    flex w-full items-center justify-center
                    gap-3 rounded-lg bg-black px-5 py-4
                    text-sm font-medium text-white
                    hover:bg-neutral-800
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
            >

                {loading ? (

                    <LoaderCircle
                        className="animate-spin"
                        size={18}
                    />

                ) : (

                    'Verify email'

                )}

            </button>

            <div className="space-y-4 text-center text-sm">

                <button
                    type="button"
                    onClick={onResend}
                    disabled={loading || seconds > 0}
                    className="font-medium underline disabled:text-neutral-400"
                >

                    {seconds > 0
                        ? `Resend code in ${seconds}s`
                        : 'Resend code'
                    }

                </button>

                <div>

                    <button
                        type="button"
                        onClick={onChangeEmail}
                        disabled={loading}
                        className="text-neutral-500 underline"
                    >
                        Change email address
                    </button>

                </div>

            </div>

        </form>

    );
}