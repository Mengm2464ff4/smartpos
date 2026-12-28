import { useEffect, useState } from 'react';

import {
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    LoaderCircle
} from 'lucide-react';

import { motion } from 'framer-motion';

import toast from 'react-hot-toast';

import {
    getOnlineOrders,
    getOrderSummary,
    updateStaffOrderStatus
} from '../services/onlineOrderService';

import { errorText } from '../services/api';

import OrderStats from '../components/orders/OrderStats';
import OrderFilters from '../components/orders/OrderFilters';
import OnlineOrdersTable from '../components/orders/OnlineOrdersTable';
import OrderDetailsModal from '../components/orders/OrderDetailsModal';


export default function OnlineOrders() {

    const [orders, setOrders] = useState([]);

    const [summary, setSummary] = useState(null);

    const [pagination, setPagination] = useState({});

    const [search, setSearch] = useState('');

    const [query, setQuery] = useState('');

    const [status, setStatus] = useState('');

    const [paymentMethod, setPaymentMethod] = useState('');

    const [page, setPage] = useState(1);

    const [revision, setRevision] = useState(0);

    const [loading, setLoading] = useState(true);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState('');

    const [selectedOrder, setSelectedOrder] = useState(null);


    // Load orders and statistics

    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);

        setError('');


        async function load() {

            try {

                const [data, stats] = await Promise.all([

                    getOnlineOrders(
                        {
                            search: query,
                            status,
                            payment_method: paymentMethod,
                            page,
                            ordering: '-created_at'
                        },
                        controller.signal
                    ),

                    getOrderSummary(
                        controller.signal
                    )

                ]);


                if (controller.signal.aborted) return;


                setOrders(data.results);

                setPagination(data);

                setSummary(stats);

            } catch (error) {

                if (!controller.signal.aborted) {
                    setError(errorText(error));
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        }


        load();

        return () => controller.abort();

    }, [query, status, paymentMethod, page, revision]);


    // Refresh page data

    function refresh() {

        setRevision(value => value + 1);

    }


    // Apply search

    function handleSearch() {

        setPage(1);

        setQuery(search.trim());

    }


    // Change status filter

    function handleStatusFilter(value) {

        setStatus(value);

        setPage(1);

    }


    // Clear filters

    function clearFilters() {

        setSearch('');

        setQuery('');

        setStatus('');

        setPaymentMethod(value);

        setPage(1);

    }


    // Update order workflow

    async function handleUpdate(order, nextStatus) {

    if (busy) return;

    if (!['CASH', 'KHQR'].includes(order.payment_method)) {

        toast.error('Unknown payment method.');

        return;

    }

    if (
        order.payment_method === 'KHQR' &&
        nextStatus !== 'CANCELLED' &&
        order.payment_status !== 'PAID'
    ) {

        toast.error(
            'KHQR payment must be verified before processing this order.'
        );

        return;

    }

    const label = nextStatus
        .replaceAll('_', ' ')
        .toLowerCase();

    let message = `Change order #${order.id} to ${label}?`;

    if (nextStatus === 'COMPLETED') {

        message = order.payment_method === 'CASH'

            ? `Complete order #${order.id}? Confirm that the order has been fulfilled and cash has been received.`

            : `Complete order #${order.id}? Confirm that the order has been fulfilled. KHQR payment must already be verified.`;

    }

    if (!window.confirm(message)) return;

    setBusy(true);

    try {

        await updateStaffOrderStatus(
            order.id,
            nextStatus
        );

        toast.success('Order status updated');

        setPage(1);

        refresh();

    } catch (error) {

        toast.error(errorText(error));

    } finally {

        setBusy(false);

    }

}

    return (

        <motion.section
            initial={{ opacity: 0, y: 10 }}

            animate={{ opacity: 1, y: 0 }}

            className="space-y-6"
        >

            {/* Page heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="space-y-2">

                    <h1 className="text-3xl font-semibold">

                        Online Orders

                    </h1>

                    <p className="text-sm text-neutral-500">

                        Manage online purchases, pickup and deliveries.

                    </p>

                </div>


                <button
                    type="button"

                    onClick={refresh}

                    disabled={loading || busy}

                    className="flex items-center gap-2 rounded-lg border bg-white px-4 py-3 text-sm disabled:opacity-50"
                >

                    <RefreshCw
                        size={17}

                        className={
                            loading ? 'animate-spin' : ''
                        }
                    />

                    Refresh

                </button>

            </div>


            {/* Statistics */}

            <OrderStats summary={summary} />


            {/* Orders table */}

            <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5">

                <OrderFilters
                    search={search}

                    setSearch={setSearch}

                    status={status}

                    paymentMethod={paymentMethod}

                    onStatusChange={handleStatusFilter}

                    onSearch={handleSearch}

                    onClear={clearFilters}
                />


                {loading ? (

                    <div className="flex items-center justify-center gap-3 py-20">

                        <LoaderCircle
                            size={25}
                            className="animate-spin"
                        />

                        Loading orders...

                    </div>

                ) : error ? (

                    <div className="space-y-4 py-16 text-center">

                        <p role="alert" className="text-red-600">

                            {error}

                        </p>

                        <button
                            type="button"

                            onClick={refresh}

                            className="rounded-lg bg-teal-700 px-5 py-3 text-white"
                        >

                            Try Again

                        </button>

                    </div>

                ) : (

                    <>

                        <OnlineOrdersTable
                            orders={orders}

                            busy={busy}

                            onOpen={setSelectedOrder}

                            onUpdate={handleUpdate}
                        />


                        {/* Pagination */}

                        <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">

                            <p className="text-sm text-neutral-500">

                                {pagination.count || 0} orders · Page {page}

                            </p>


                            <div className="flex items-center gap-3">

                                <button
                                    type="button"

                                    disabled={!pagination.previous}

                                    onClick={() =>
                                        setPage(value => value - 1)
                                    }

                                    className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm disabled:opacity-30"
                                >

                                    <ChevronLeft size={16} />

                                    Previous

                                </button>


                                <button
                                    type="button"

                                    disabled={!pagination.next}

                                    onClick={() =>
                                        setPage(value => value + 1)
                                    }

                                    className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm disabled:opacity-30"
                                >

                                    Next

                                    <ChevronRight size={16} />

                                </button>

                            </div>

                        </div>

                    </>

                )}

            </section>


            {/* Order details modal */}

            {selectedOrder !== null && (

                <OrderDetailsModal
                    key={selectedOrder}

                    orderId={selectedOrder}

                    revision={revision}

                    busy={busy}

                    onClose={() =>
                        setSelectedOrder(null)
                    }

                    onUpdate={handleUpdate}
                />

            )}

        </motion.section>

    );

}