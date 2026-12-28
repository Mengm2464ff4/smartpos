import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    Truck,
    Store,
    CheckCircle,
    Banknote,
    QrCode,
    Tag,
    LoaderCircle,
    ShieldCheck,
    X
} from 'lucide-react';

import toast from 'react-hot-toast';

import {
    useShop,
    useShopCart
} from '../../store/shopStore';

import {
    createOrder,
    validateCoupon
} from '../../services/shopService';

import { errorText } from '../../services/api';
import { money } from '../../utils/format';

import AddressSelector from '../../components/shop/addresses/AddressSelector';


const fieldClass =
    'w-full rounded-md border border-neutral-300 bg-white px-4 py-3 text-sm outline-none focus:border-black disabled:opacity-50';


export default function Checkout() {

    const account = useShop(state => state.account);
    const token = useShop(state => state.token);

    const items = useShopCart(state => state.items);
    const clear = useShopCart(state => state.clear);

    const [name, setName] = useState(account?.name || '');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');

    const [fulfillment, setFulfillment] = useState('DELIVERY');

    const [couponInput, setCouponInput] = useState('');
    const [couponPreview, setCouponPreview] = useState(null);
    const [couponError, setCouponError] = useState('');
    const [couponLoading, setCouponLoading] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [order, setOrder] = useState(null);

    const pendingRequest = useRef(null);
    const submitting = useRef(false);
    const checkingCoupon = useRef(false);

    // Keep KHQR disabled until PayWay is ready
    const paymentMethod = 'CASH';

    const busy = loading || couponLoading;

    const orderItems = items.map(item => ({
        product: item.id,
        quantity: item.quantity
    }));

    const subtotal = items.reduce(
        (sum, item) =>
            sum + Number(item.selling_price) * item.quantity,
        0
    );

    const couponCode = couponInput.trim().toUpperCase();

    const couponKey = JSON.stringify([
        couponCode,
        items.map(item => [
            item.id,
            item.quantity,
            item.selling_price
        ])
    ]);

    // Prevent using a coupon preview for a changed cart
    const appliedCoupon =
        couponPreview?.key === couponKey
            ? couponPreview.data
            : null;

    const estimatedSubtotal =
        appliedCoupon?.subtotal ?? subtotal;

    const discount =
        appliedCoupon?.discount ?? 0;

    const total =
        appliedCoupon?.total ?? subtotal;


    // Select saved delivery address
    function handleAddressSelect(savedAddress) {

        if (!savedAddress || submitting.current) return;

        setName(savedAddress.name);
        setPhone(savedAddress.phone);
        setAddress(savedAddress.address);
        setError('');

    }


    // Remove coupon
    function removeCoupon() {

        setCouponInput('');
        setCouponPreview(null);
        setCouponError('');

    }


    // Validate coupon with Django
    async function handleApplyCoupon() {

        if (
            submitting.current ||
            checkingCoupon.current
        ) return;

        setCouponError('');
        setCouponPreview(null);

        if (!couponCode) {

            setCouponError('Please enter a coupon code.');

            return;

        }

        if (!items.length) {

            setCouponError('Your cart is empty.');

            return;

        }

        checkingCoupon.current = true;

        setCouponLoading(true);

        try {

            const result = await validateCoupon({

                coupon_code: couponCode,

                items: orderItems

            });

            setCouponPreview({
                key: couponKey,
                data: result
            });

        } catch (error) {

            setCouponError(
                errorText(error)
            );

        } finally {

            checkingCoupon.current = false;

            setCouponLoading(false);

        }

    }


    // Submit customer order
    async function handleSubmit(event) {

        event.preventDefault();

        if (
            submitting.current ||
            checkingCoupon.current
        ) return;

        setError('');

        if (!items.length || items.length > 50) {

            setError(
                'Select between 1 and 50 different products.'
            );

            return;

        }

        if (!name.trim() || !phone.trim()) {

            setError(
                'Please enter your full name and phone number.'
            );

            return;

        }

        if (
            fulfillment === 'DELIVERY' &&
            !address.trim()
        ) {

            setError(
                'Please enter your delivery address.'
            );

            return;

        }

        if (couponCode && !appliedCoupon) {

            setError(
                'Please apply or remove your coupon before placing the order.'
            );

            return;

        }

        const values = {

            name: name.trim(),

            phone: phone.trim(),

            address:
                fulfillment === 'DELIVERY'
                    ? address.trim()
                    : '',

            fulfillment,

            payment_method: paymentMethod,

            items: orderItems,

            ...(appliedCoupon
                ? {
                    coupon_code: appliedCoupon.coupon_code
                }
                : {})

        };

        // Reuse the same order key for unchanged retries
        const fingerprint = JSON.stringify(values);

        if (
            pendingRequest.current?.fingerprint !== fingerprint
        ) {

            pendingRequest.current = {

                fingerprint,

                key: crypto.randomUUID()

            };

        }

        submitting.current = true;

        setLoading(true);

        try {

            const result = await createOrder({

                ...values,

                order_key: pendingRequest.current.key

            });

            setOrder(result);

            clear();

            toast.success('Order placed successfully!');

        } catch (error) {

            const status = error.response?.status;

            if (!status || status >= 500) {

                setError(
                    `${errorText(error)} Check My Orders before placing another order.`
                );

            } else {

                setError(errorText(error));

            }

        } finally {

            submitting.current = false;

            setLoading(false);

        }

    }


    // Successful order
    if (order) {

        return (

            <section className="mx-auto max-w-xl px-4 py-16 text-center">

                <CheckCircle
                    size={72}
                    className="mx-auto mb-6 text-green-600"
                    strokeWidth={1.5}
                />

                <h1 className="text-3xl font-semibold">
                    Thank you for your order!
                </h1>

                <p className="mt-3 text-neutral-500">
                    Order #{order.id}
                </p>

                <div className="my-8 space-y-4 rounded-xl border bg-white p-6">

                    <div className="flex justify-between">
                        <span>Order status</span>
                        <span className="font-medium text-amber-600">
                            {order.status}
                        </span>
                    </div>

                    <div className="flex justify-between">
                        <span>Payment method</span>
                        <strong>Cash</strong>
                    </div>

                    <div className="flex justify-between border-t pt-4">
                        <span>Total</span>
                        <strong className="text-xl">
                            {money(order.total)}
                        </strong>
                    </div>

                </div>

                <p className="mb-8 text-sm text-neutral-500">
                    Your order has been submitted to our store.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row">

                    <Link
                        to={`/shop/orders/${order.id}`}
                        className="flex-1 bg-black px-6 py-3 text-white"
                    >
                        View Order
                    </Link>

                    <Link
                        to="/shop"
                        className="flex-1 border border-black px-6 py-3"
                    >
                        Continue Shopping
                    </Link>

                </div>

            </section>

        );

    }


    // Require customer login
    if (!token) {

        return (

            <div className="shop-empty">

                <h1>Please sign in</h1>

                <p>
                    You must sign in before placing an order.
                </p>

                <Link
                    to="/shop/login"
                    className="btn btn-primary"
                >
                    Customer Login
                </Link>

            </div>

        );

    }


    // Empty shopping cart
    if (!items.length) {

        return (

            <div className="shop-empty">

                <h1>Your cart is empty</h1>

                <Link
                    to="/shop"
                    className="btn btn-primary"
                >
                    Browse Products
                </Link>

            </div>

        );

    }


    return (

        <section className="mx-auto max-w-7xl px-4 py-10">

            <h1 className="mb-8 text-3xl font-semibold md:text-4xl">
                Checkout
            </h1>

            <form
                onSubmit={handleSubmit}
                className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]"
            >

                {/* Checkout form */}

                <fieldset
                    disabled={busy}
                    className="min-w-0 space-y-8"
                >

                    {error && (

                        <div
                            role="alert"
                            className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            {error}
                        </div>

                    )}

                    {/* Delivery method */}

                    <div className="space-y-4 rounded-xl border bg-white p-5 md:p-6">

                        <h2 className="text-xl font-semibold">
                            Delivery Method
                        </h2>

                        <div className="grid gap-3 sm:grid-cols-2">

                            <label className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                                fulfillment === 'DELIVERY'
                                    ? 'border-black bg-neutral-50'
                                    : 'border-neutral-200'
                            }`}>

                                <input
                                    type="radio"
                                    name="fulfillment"
                                    value="DELIVERY"
                                    checked={fulfillment === 'DELIVERY'}
                                    onChange={() => setFulfillment('DELIVERY')}
                                    className="accent-black"
                                />

                                <Truck size={24} />

                                <div>

                                    <p className="font-medium">
                                        Home Delivery
                                    </p>

                                    <p className="text-xs text-neutral-500">
                                        Deliver to your address
                                    </p>

                                </div>

                            </label>

                            <label className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                                fulfillment === 'PICKUP'
                                    ? 'border-black bg-neutral-50'
                                    : 'border-neutral-200'
                            }`}>

                                <input
                                    type="radio"
                                    name="fulfillment"
                                    value="PICKUP"
                                    checked={fulfillment === 'PICKUP'}
                                    onChange={() => setFulfillment('PICKUP')}
                                    className="accent-black"
                                />

                                <Store size={24} />

                                <div>

                                    <p className="font-medium">
                                        Store Pickup
                                    </p>

                                    <p className="text-xs text-neutral-500">
                                        Collect at our store
                                    </p>

                                </div>

                            </label>

                        </div>

                    </div>

                    {/* Contact information */}

                    <div className="space-y-5 rounded-xl border bg-white p-5 md:p-6">

                        <h2 className="text-xl font-semibold">
                            Contact Information
                        </h2>

                        {fulfillment === 'DELIVERY' && (

                            <div className="rounded-lg bg-neutral-50 p-4">

                                <AddressSelector
                                    onSelect={handleAddressSelect}
                                />

                            </div>

                        )}

                        <div className="space-y-2">

                            <label htmlFor="checkout-name">
                                Full Name
                            </label>

                            <input
                                id="checkout-name"
                                value={name}
                                maxLength={160}
                                autoComplete="name"
                                onChange={event =>
                                    setName(event.target.value)
                                }
                                placeholder="Enter your full name"
                                required
                                className={fieldClass}
                            />

                        </div>

                        <div className="space-y-2">

                            <label htmlFor="checkout-phone">
                                Phone Number
                            </label>

                            <input
                                id="checkout-phone"
                                type="tel"
                                value={phone}
                                maxLength={30}
                                autoComplete="tel"
                                onChange={event =>
                                    setPhone(event.target.value)
                                }
                                placeholder="Enter your phone number"
                                required
                                className={fieldClass}
                            />

                        </div>

                        {fulfillment === 'DELIVERY' && (

                            <div className="space-y-2">

                                <label htmlFor="checkout-address">
                                    Delivery Address
                                </label>

                                <textarea
                                    id="checkout-address"
                                    value={address}
                                    onChange={event =>
                                        setAddress(event.target.value)
                                    }
                                    maxLength={500}
                                    autoComplete="street-address"
                                    placeholder="House number, street, Sangkat, Khan and city"
                                    rows={4}
                                    required
                                    className={fieldClass}
                                />

                            </div>

                        )}

                    </div>

                    {/* Payment method */}

                    <div className="space-y-4 rounded-xl border bg-white p-5 md:p-6">

                        <h2 className="text-xl font-semibold">
                            Payment Method
                        </h2>

                        {/* Cash payment */}

                        <label className="flex items-center gap-4 rounded-lg border border-black bg-neutral-50 p-4">

                            <input
                                type="radio"
                                name="payment-method"
                                value="CASH"
                                checked
                                readOnly
                                className="accent-black"
                            />

                            <div className="rounded-lg bg-neutral-200 p-3">
                                <Banknote size={28} />
                            </div>

                            <div className="flex-1">

                                <p className="font-semibold">

                                    {fulfillment === 'DELIVERY'
                                        ? 'Cash on Delivery'
                                        : 'Cash at Pickup'}

                                </p>

                                <p className="mt-1 text-sm text-neutral-500">

                                    {fulfillment === 'DELIVERY'
                                        ? 'Pay when your order arrives.'
                                        : 'Pay when you collect your order.'}

                                </p>

                            </div>

                        </label>

                        {/* ABA KHQR - not enabled yet */}

                        <label className="flex cursor-not-allowed items-center gap-4 rounded-lg border border-neutral-200 p-4 opacity-70">

                            <input
                                type="radio"
                                name="payment-method"
                                value="KHQR"
                                disabled
                            />

                            <div className="rounded-lg bg-sky-50 p-3">

                                <QrCode
                                    size={28}
                                    className="text-sky-700"
                                />

                            </div>

                            <div className="flex-1">

                                <div className="flex flex-wrap items-center gap-2">

                                    <p className="font-semibold">
                                        ABA KHQR
                                    </p>

                                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-700">
                                        Coming soon
                                    </span>

                                </div>

                                <p className="mt-1 text-sm text-neutral-500">
                                    Scan and pay using your banking app.
                                </p>

                            </div>

                        </label>

                        <p className="flex items-center gap-2 text-xs text-neutral-500">

                            <ShieldCheck size={16} />

                            Payment is collected when you receive
                            or collect your order.

                        </p>

                    </div>

                </fieldset>

                {/* Order summary */}

                <aside className="space-y-6 rounded-xl border bg-white p-5 lg:sticky lg:top-24 md:p-6">

                    <h2 className="text-xl font-semibold">
                        Order Summary
                    </h2>

                    {/* Products */}

                    <div className="space-y-4">

                        {items.map(item => (

                            <div
                                key={item.id}
                                className="flex items-start justify-between gap-4"
                            >

                                <div>

                                    <p className="font-medium">
                                        {item.name}
                                    </p>

                                    <p className="text-sm text-neutral-500">
                                        Quantity: {item.quantity}
                                    </p>

                                </div>

                                <strong className="whitespace-nowrap text-sm">

                                    {money(
                                        Number(item.selling_price) *
                                        item.quantity
                                    )}

                                </strong>

                            </div>

                        ))}

                    </div>

                    {/* Coupon */}

                    <div className="space-y-3 border-y py-5">

                        <label
                            htmlFor="checkout-coupon"
                            className="flex items-center gap-2 font-medium"
                        >

                            <Tag size={18} />

                            Discount Code

                        </label>

                        <div className="flex gap-2">

                            <input
                                id="checkout-coupon"
                                value={couponInput}
                                maxLength={50}
                                disabled={busy}
                                placeholder="Enter coupon"
                                onChange={event => {

                                    setCouponInput(
                                        event.target.value.toUpperCase()
                                    );

                                    setCouponPreview(null);
                                    setCouponError('');

                                }}
                                className={`${fieldClass} min-w-0`}
                            />

                            <button
                                type="button"
                                onClick={handleApplyCoupon}
                                disabled={busy || !couponCode}
                                className="bg-black px-4 text-sm text-white disabled:opacity-40"
                            >

                                {couponLoading
                                    ? <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                      />
                                    : 'Apply'}

                            </button>

                        </div>

                        {couponError && (

                            <p
                                role="alert"
                                className="text-sm text-red-600"
                            >
                                {couponError}
                            </p>

                        )}

                        {appliedCoupon && (

                            <div className="rounded-md bg-green-50 p-3 text-sm text-green-700">

                                <p className="font-medium">
                                    {appliedCoupon.coupon_code} applied
                                </p>

                                <p className="mt-1">
                                    {appliedCoupon.description ||
                                        'Discount applied successfully.'}
                                </p>

                            </div>

                        )}

                        {couponInput && (

                            <button
                                type="button"
                                disabled={busy}
                                onClick={removeCoupon}
                                className="flex items-center gap-1 text-xs text-neutral-500 underline"
                            >

                                <X size={14} />

                                Remove code

                            </button>

                        )}

                    </div>

                    {/* Order totals */}

                    <div className="space-y-3 text-sm">

                        <div className="flex justify-between">

                            <span className="text-neutral-500">
                                Subtotal
                            </span>

                            <span>
                                {money(estimatedSubtotal)}
                            </span>

                        </div>

                        {appliedCoupon && (

                            <div className="flex justify-between text-green-700">

                                <span>Coupon discount</span>

                                <span>-{money(discount)}</span>

                            </div>

                        )}

                        <div className="flex justify-between border-t pt-4 text-xl font-semibold">

                            <span>
                                Estimated Total
                            </span>

                            <span>{money(total)}</span>

                        </div>

                    </div>

                    {/* Submit */}

                    <button
                        type="submit"
                        disabled={busy}
                        className="flex w-full items-center justify-center gap-2 bg-black px-5 py-4 font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                    >

                        {loading && (

                            <LoaderCircle
                                size={20}
                                className="animate-spin"
                            />

                        )}

                        {loading
                            ? 'Placing Order...'
                            : 'Place Order'}

                    </button>

                    <Link
                        to="/shop/cart"
                        className="block text-center text-sm text-neutral-500 underline underline-offset-4"
                    >
                        Back to Cart
                    </Link>

                </aside>

            </form>

        </section>

    );

}