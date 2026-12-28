import { useEffect, useState } from 'react';

import { Link, Navigate } from 'react-router-dom';

import {
    Package,
    RefreshCw,
    Truck,
    Store,
    CheckCircle,
    Clock,
    XCircle,
    ArrowUpRight 
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useShop } from '../../store/shopStore';

import {
    getOrders,
    cancelOrder
} from '../../services/shopService';

import { money } from '../../utils/format';

import { errorText } from '../../services/api';


const statuses = {
    PENDING: 'Pending',
    CONFIRMED: 'Confirmed',
    OUT_FOR_DELIVERY: 'Out for delivery',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled'
};


function OrderTracking({ order }) {

    if (order.status === 'CANCELLED') {

        return (

            <div className="order-cancelled">

                <XCircle size={20} />

                This order has been cancelled.

            </div>

        );

    }


    const steps = [

        {
            status: 'PENDING',
            label: 'Order placed',
            icon: Clock
        },

        {
            status: 'CONFIRMED',
            label: 'Confirmed',
            icon: Package
        },

        ...(order.fulfillment === 'DELIVERY' ? [

            {
                status: 'OUT_FOR_DELIVERY',
                label: 'Out for delivery',
                icon: Truck
            }

        ] : []),

        {
            status: 'COMPLETED',
            label: 'Completed',
            icon: CheckCircle
        }

    ];


    const current = steps.findIndex(
        (step) => step.status === order.status
    );


    return (

        <div className="order-tracking">

            {steps.map((step, index) => {

                const Icon = step.icon;

                return (

                    <div
                        key={step.status}
                        className={
                            `order-step ${
                                index <= current
                                    ? 'order-step-active'
                                    : ''
                            }`
                        }
                    >

                        <div className="order-step-icon">

                            <Icon size={22} />

                        </div>

                        <span>{step.label}</span>

                    </div>

                );

            })}

        </div>

    );

}


export default function Orders() {

    const token = useShop((state) => state.token);

    const [orders, setOrders] = useState([]);

    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({});

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [cancelling, setCancelling] = useState(null);


    async function loadOrders() {

        setLoading(true);

        setError('');

        try {

            const data = await getOrders(page);

            setOrders(data.results);

            setPagination(data);

        } catch (error) {

            setError(errorText(error));

        } finally {

            setLoading(false);

        }

    }


    useEffect(() => {

        if (token) {

            loadOrders();

        }

    }, [token, page]);


    async function handleCancel(id) {

        if (!window.confirm('Cancel this order?')) {

            return;

        }

        setCancelling(id);

        try {

            await cancelOrder(id);

            toast.success('Order cancelled successfully');

            await loadOrders();

        } catch (error) {

            toast.error(errorText(error));

        } finally {

            setCancelling(null);

        }

    }


    if (!token) {

        return <Navigate to="/shop/login" replace />;

    }


    return (

        <section className="shop-section">

            <div className="shop-section-heading">

                <div>

                    <h1>My Orders</h1>

                    <p>View and track your purchases.</p>

                </div>

                <button
                    className="btn btn-secondary"
                    onClick={loadOrders}
                    disabled={loading}
                >

                    <RefreshCw size={18} />

                    Refresh

                </button>

            </div>


            {loading ? (

                <p>Loading orders...</p>

            ) : error ? (

                <p className="shop-error" role="alert">

                    {error}

                </p>

            ) : !orders.length ? (

                <div className="shop-empty">

                    <Package size={64} />

                    <h1>No orders yet</h1>

                    <p>Your orders will appear here.</p>

                    <Link
                        to="/shop"
                        className="btn btn-primary"
                    >

                        Start Shopping

                    </Link>

                </div>

            ) : (

                <>

                    {orders.map((order) => (

                        <article
                            className="order-card"
                            key={order.id}
                        >

                            <div className="order-header">

                                <div>

                                    <h2>Order #{order.id}</h2>

                                    <p>

                                        {new Date(
                                            order.created_at
                                        ).toLocaleString()}

                                    </p>

                                </div>

                                <span
                                    className={
                                        `order-status status-${order.status.toLowerCase()}`
                                    }
                                >

                                    {statuses[order.status]}

                                </span>

                            </div>


                            <OrderTracking order={order} />


                            <div className="order-products">

                                {order.items.map((item) => (

                                    <div
                                        className="order-product"
                                        key={item.product}
                                    >

                                        <div>

                                            <strong>

                                                {item.product_name}

                                            </strong>

                                            <p>

                                                Quantity: {item.quantity}

                                            </p>

                                        </div>

                                        <strong>

                                            {money(item.total)}

                                        </strong>

                                    </div>

                                ))}

                            </div>


                            <div className="order-delivery">

                                {order.fulfillment === 'DELIVERY'
                                    ? <Truck size={22} />
                                    : <Store size={22} />
                                }

                                <div>

                                    <strong>

                                        {order.fulfillment === 'DELIVERY'
                                            ? 'Home Delivery'
                                            : 'Store Pickup'
                                        }

                                    </strong>

                                    <p>{order.name}</p>

                                    <p>{order.phone}</p>

                                    <p>{order.address}</p>

                                </div>

                            </div>


                            <div className="order-footer">

                                <div>

                                    <p>Order total</p>

                                    <h2>{money(order.total)}</h2>

                                </div>

                                {order.status === 'PENDING' && (

                                    <button
                                        className="order-cancel-button"
                                        disabled={cancelling !== null}
                                        onClick={() =>
                                            handleCancel(order.id)
                                        }
                                    >

                                        {cancelling === order.id
                                            ? 'Cancelling...'
                                            : 'Cancel Order'
                                        }

                                    </button>

                                )}

                            </div>

                            <Link
    to={`/shop/orders/${order.id}`}

    className="
        inline-flex items-center gap-3
        bg-black px-5 py-3
        text-sm font-medium text-white
        transition-colors hover:bg-neutral-800
    "
>

    View Order Details

    <ArrowUpRight size={17} />

</Link>

                        </article>

                    ))}


                    <div className="shop-pager">

                        <button
                            className="btn btn-secondary"
                            disabled={!pagination.previous}
                            onClick={() => setPage(page - 1)}
                        >

                            Previous

                        </button>

                        <span>Page {page}</span>

                        <button
                            className="btn btn-secondary"
                            disabled={!pagination.next}
                            onClick={() => setPage(page + 1)}
                        >

                            Next

                        </button>

                    </div>

                </>

            )}

        </section>

    );

}