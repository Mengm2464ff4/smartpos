export default function OTPInput({
    value,
    onChange,
    disabled
}) {

    function handleChange(event) {

        const code = event.target.value
            .replace(/[^0-9]/g, '')
            .slice(0, 6);

        onChange(code);
    }


    return (

        <div className="space-y-3">

            <label
                htmlFor="verification-code"
                className="block text-sm font-medium"
            >
                Verification code
            </label>

            <input
                id="verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={value}
                onChange={handleChange}
                disabled={disabled}
                placeholder="000000"
                required
                className="
                    w-full rounded-lg border border-neutral-300
                    px-4 py-5 text-center text-3xl font-semibold
                    tracking-[0.45em] outline-none
                    transition-colors focus:border-black
                    disabled:opacity-50
                "
            />

            <p className="text-center text-xs text-neutral-500">
                Enter the 6-digit code sent to your email.
            </p>

        </div>

    );
}