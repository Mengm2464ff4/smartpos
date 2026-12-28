import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    QrCode,
    Clock,
    CheckCircle,
    RefreshCw,
    ExternalLink,
    LoaderCircle,
    ShieldCheck
} from 'lucide-react';

import {
    getOrderPayment,
    initiateOrderPayment,
    verifyOrderPayment
} from '../../../services/shopService';

import { errorText } from '../../../services/api';
import { money } from '../../../utils/format';


const statusLabels = {
    NOT_STARTED: 'Not started',
    CREATED: 'Awaiting payment',
    PENDING: 'Payment pending',
    PAID: 'Payment verified',
    FAILED: 'Payment failed',
    EXPIRED: 'Payment expired',
    REVIEW: 'Requires review',
    REFUNDED: 'Refunded',
    CANCELLED: 'Cancelled'
};


// Validate hosted checkout URL
function getSafeCheckoutUrl(value) {

    if (
        typeof value !== 'string' ||
        !value ||
        value.length > 2048 ||
        /\s|[\u0000-\u001f\u007f\\]/.test(value)
    ) {

        return null;

    }

    try {

        const url = new URL(value);

        if (
            url.protocol !== 'https:' ||
            url.host !== 'qrapi.payway.com.kh' ||
            url.username ||
            url.password ||
            url.pathname === '/' ||
            url.hash
        ) {

            return null;

        }

        return value;

    } catch {

        return null;

    }

}


export default function KHQRPaymentPanel({ order }) {

    const [payment, setPayment] = useState(null);

    const [loadError, setLoadError] = useState('');

    const [actionError, setActionError] = useState('');

    const [action, setAction] = useState('');

    const [revision, setRevision] = useState(0);

    const [now, setNow] = useState(Date.now);

    const actionLock = useRef(false);


    // Load payment status from Django
    useEffect(() => {

        const controller = new AbortController();

        setPayment(null);

        setLoadError('');

        getOrderPayment(
            order.id,
            controller.signal
        )
            .then(data => {

                if (controller.signal.aborted) return;

                if (
                    !data ||
                    String(data.order_id) !== String(order.id)
                ) {

                    throw new Error(
                        'Invalid payment response.'
                    );

                }

                setPayment(data);

            })
            .catch(error => {

                if (!controller.signal.aborted) {

                    setLoadError(errorText(error));

                }

            });

        return () => controller.abort();

    }, [order.id, revision]);


    // Update QR countdown
    useEffect(() => {

        if (
            payment?.status !== 'PENDING' ||
            !payment?.expires_at
        ) return;

        setNow(Date.now());

        const timer = window.setInterval(() => {

            setNow(Date.now());

        }, 1000);

        return () => window.clearInterval(timer);

    }, [payment?.status, payment?.expires_at]);


    const expiresAt = Date.parse(
        payment?.expires_at || ''
    );

    const remainingSeconds = Number.isFinite(expiresAt)
        ? Math.max(
            0,
            Math.ceil((expiresAt - now) / 1000)
        )
        : null;

    const minutes = String(
        Math.floor((remainingSeconds ?? 0) / 60)
    ).padStart(2, '0');

    const seconds = String(
        (remainingSeconds ?? 0) % 60
    ).padStart(2, '0');


    const isPaid = payment?.status === 'PAID';

    const enabled = payment?.checkout_enabled === true;

    const checkoutUrl =
        enabled &&
        payment?.status === 'PENDING' &&
        payment?.order_status === 'PENDING' &&
        remainingSeconds > 0
            ? getSafeCheckoutUrl(payment.checkout_url)
            : null;

    const canInitiate =
        enabled &&
        payment?.can_initiate === true &&
        !checkoutUrl;

    const canVerify =
        enabled &&
        payment?.can_verify === true;


    function refreshPayment() {

        setPayment(null);

        setLoadError('');

        setRevision(previous => previous + 1);

    }


    // Initiate or verify payment
    async function handlePaymentAction(type) {

        if (actionLock.current) return;

        if (type === 'initiate' && !canInitiate) return;

        if (type === 'verify' && !canVerify) return;

        if (
            type !== 'initiate' &&
            type !== 'verify'
        ) return;

        actionLock.current = true;

        setAction(type);

        setActionError('');

        try {

            if (type === 'initiate') {

                await initiateOrderPayment(order.id);

            } else {

                await verifyOrderPayment(order.id);

            }

        } catch (error) {

            setActionError(errorText(error));

        } finally {

            // Always reload server status after an attempt
            refreshPayment();

            setAction('');

            actionLock.current = false;

        }

    }


    return (

        <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5">

            {/* Payment header */}

            <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                    <div className="rounded-lg bg-sky-50 p-3">

                        <QrCode
                            size={26}
                            className="text-sky-700"
                        />

                    </div>

                    <div>

                        <h2 className="font-semibold">
                            ABA KHQR
                        </h2>

                        <p className="text-xs text-neutral-500">
                            Online payment
                        </p>

                    </div>

                </div>

                <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-600">

                    Sandbox

                </span>

            </div>


            {/* Loading state */}

            {!payment && !loadError && (

                <div className="flex items-center justify-center gap-2 py-8 text-sm text-neutral-500">

                    <LoaderCircle
                        size={20}
                        className="animate-spin"
                    />

                    Loading payment status...

                </div>

            )}


            {/* Loading error */}

            {loadError && (

                <div className="space-y-3">

                    <p
                        role="alert"
                        className="rounded-md bg-red-50 p-3 text-sm text-red-700"
                    >

                        {loadError}

                    </p>

                    <button
                        type="button"
                        onClick={refreshPayment}
                        className="w-full rounded-md border px-4 py-3 text-sm"
                    >

                        Try Again

                    </button>

                </div>

            )}


            {/* Payment information */}

            {payment && (

                <>

                    <div className="space-y-2 border-y py-6 text-center">

                        <p className="text-sm text-neutral-500">

                            {isPaid ? 'Amount paid' : 'Amount to pay'}

                        </p>

                        <h3 className="text-3xl font-semibold">

                            {money(payment.amount)}

                        </h3>

                        <p className="text-xs text-neutral-400">

                            {payment.currency}

                        </p>

                        <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                            isPaid
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-700'
                        }`}>

                            {statusLabels[payment.status] ||
                                'Unknown payment status'}

                        </span>

                    </div>


                    {/* Verified payment */}

                    {isPaid ? (

                        <div className="space-y-3 rounded-lg bg-green-50 p-5 text-center text-green-700">

                            <CheckCircle
                                size={40}
                                className="mx-auto"
                            />

                            <h3 className="font-semibold">

                                Payment Successful

                            </h3>

                            <p className="text-sm">

                                Your payment has been verified.
                                Follow your order status for fulfillment.

                            </p>

                            {payment.verified_at && (

                                <p className="text-xs">

                                    Verified on {new Date(
                                        payment.verified_at
                                    ).toLocaleString()}

                                </p>

                            )}

                        </div>

                    ) : !enabled ? (

                        <div className="space-y-3 rounded-lg bg-neutral-50 p-6 text-center">

                            <QrCode
                                size={42}
                                className="mx-auto text-neutral-400"
                            />

                            <h3 className="font-medium">

                                Payment currently unavailable

                            </h3>

                            <p className="text-sm text-neutral-500">

                                KHQR payment is not enabled yet.

                            </p>

                        </div>

                    ) : (

                        <>

                            {/* Hosted checkout */}

                            {checkoutUrl && (

                                <div className="space-y-4 rounded-lg bg-neutral-50 p-5 text-center">

                                    <QrCode
                                        size={40}
                                        className="mx-auto text-sky-700"
                                    />

                                    <p className="text-sm text-neutral-600">

                                        Open PayWay checkout to access
                                        your payment QR.

                                    </p>

                                    <a
                                        href={checkoutUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={event => {

                                            if (Date.now() >= expiresAt) {

                                                event.preventDefault();

                                                refreshPayment();

                                            }

                                        }}
                                        className="flex items-center justify-center gap-2 bg-sky-700 px-4 py-3 text-sm font-medium text-white"
                                    >

                                        Open PayWay Checkout

                                        <ExternalLink size={16} />

                                    </a>

                                </div>

                            )}


                            {/* Countdown */}

                            {payment.status === 'PENDING' &&
                                remainingSeconds !== null && (

                                <div className="flex items-center justify-center gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-700">

                                    <Clock size={18} />

                                    {remainingSeconds > 0
                                        ? `Time remaining: ${minutes}:${seconds}`
                                        : 'QR time expired. Check payment status.'}

                                </div>

                            )}


                            {/* Generate payment */}

                            {canInitiate && (

                                <button
                                    type="button"
                                    disabled={Boolean(action)}
                                    onClick={() =>
                                        handlePaymentAction('initiate')
                                    }
                                    className="flex w-full items-center justify-center gap-2 rounded-md bg-black px-4 py-3 text-sm text-white disabled:opacity-50"
                                >

                                    {action === 'initiate' && (

                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />

                                    )}

                                    {action === 'initiate'
                                        ? 'Preparing payment...'
                                        : 'Generate KHQR Payment'}

                                </button>

                            )}


                            {/* Verify payment */}

                            {canVerify && (

                                <button
                                    type="button"
                                    disabled={Boolean(action)}
                                    onClick={() =>
                                        handlePaymentAction('verify')
                                    }
                                    className="flex w-full items-center justify-center gap-2 rounded-md border border-black px-4 py-3 text-sm disabled:opacity-50"
                                >

                                    {action === 'verify' ? (

                                        <LoaderCircle
                                            size={17}
                                            className="animate-spin"
                                        />

                                    ) : (

                                        <RefreshCw size={17} />

                                    )}

                                    {action === 'verify'
                                        ? 'Verifying payment...'
                                        : 'Check Payment Status'}

                                </button>

                            )}

                        </>

                    )}


                    {/* Payment action errors */}

                    {actionError && (

                        <p
                            role="alert"
                            className="rounded-md bg-red-50 p-3 text-sm text-red-700"
                        >

                            {actionError}

                        </p>

                    )}


                    {/* Refresh local payment status */}

                    <button
                        type="button"
                        onClick={refreshPayment}
                        disabled={Boolean(action)}
                        className="flex w-full items-center justify-center gap-2 text-sm text-neutral-500 hover:text-black disabled:opacity-50"
                    >

                        <RefreshCw size={15} />

                        Refresh Status

                    </button>

                </>

            )}


            <div className="flex items-center justify-center gap-2 border-t pt-4 text-xs text-neutral-500">

                <ShieldCheck size={16} />

                Server-verified payment status

            </div>

        </section>

    );

}