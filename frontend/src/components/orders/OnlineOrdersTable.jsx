import {
    Eye,
    ShoppingBag,
    Banknote,
    QrCode
} from 'lucide-react';

import { money } from '../../utils/format';

import OrderStatusBadge from '../shop/orders/OrderStatusBadge';

import OrderStatusActions from './OrderStatusActions';

import PaymentStatusBadge from './PaymentStatusBadge';


export default function OnlineOrdersTable({
    orders,
    busy,
    onOpen,
    onUpdate
}) {

    if (!orders.length) {

        return (

            <div className="space-y-3 py-20 text-center text-neutral-500">

                <ShoppingBag
                    size={40}
                    className="mx-auto"
                />

                <p>No online orders found.</p>

            </div>

        );

    }


    return (

        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="border-y bg-neutral-50 text-neutral-500">

                    <tr>

                        <th className="p-4">Order</th>

                        <th className="p-4">Customer</th>

                        <th className="p-4">Fulfillment</th>

                        <th className="p-4">Total</th>

                        <th className="p-4">Payment Method</th>

                        <th className="p-4">Payment Status</th>

                        <th className="p-4">Order Status</th>

                        <th className="p-4">Placed At</th>

                        <th className="p-4">Actions</th>

                    </tr>

                </thead>


                <tbody className="divide-y divide-neutral-100">

                    {orders.map(order => (

                        <tr
                            key={order.id}
                            className="hover:bg-neutral-50"
                        >

                            {/* Order number */}

                            <td className="p-4 font-semibold">

                                #{String(order.id).padStart(6, '0')}

                            </td>


                            {/* Customer */}

                            <td className="p-4">

                                <p className="font-medium">
                                    {order.name}
                                </p>

                                <p className="mt-1 text-xs text-neutral-500">
                                    {order.phone}
                                </p>

                            </td>


                            {/* Fulfillment */}

                            <td className="p-4">

                                {order.fulfillment === 'DELIVERY'
                                    ? 'Home Delivery'
                                    : order.fulfillment === 'PICKUP'
                                        ? 'Store Pickup'
                                        : order.fulfillment}

                            </td>


                            {/* Order total */}

                            <td className="p-4 font-semibold">

                                {money(order.total)}

                            </td>


                            {/* Payment method */}

                            <td className="p-4">

                                {order.payment_method === 'KHQR' ? (

                                    <div className="flex items-center gap-2">

                                        <div className="rounded-md bg-sky-50 p-2">

                                            <QrCode
                                                size={18}
                                                className="text-sky-700"
                                            />

                                        </div>

                                        <div>

                                            <p className="font-medium">
                                                ABA KHQR
                                            </p>

                                            <p className="text-xs text-neutral-500">
                                                Sandbox
                                            </p>

                                        </div>

                                    </div>

                                ) : order.payment_method === 'CASH' ? (

                                    <div className="flex items-center gap-2">

                                        <div className="rounded-md bg-green-50 p-2">

                                            <Banknote
                                                size={18}
                                                className="text-green-700"
                                            />

                                        </div>

                                        <div>

                                            <p className="font-medium">
                                                Cash
                                            </p>

                                            <p className="text-xs text-neutral-500">

                                                {order.fulfillment === 'DELIVERY'
                                                    ? 'On delivery'
                                                    : 'At pickup'}

                                            </p>

                                        </div>

                                    </div>

                                ) : (

                                    <span className="text-neutral-500">
                                        Unknown
                                    </span>

                                )}

                            </td>


                            {/* Payment status */}

                            <td className="p-4">

                                <PaymentStatusBadge
                                    status={order.payment_status}
                                    method={order.payment_method}
                                />

                            </td>


                            {/* Order fulfillment status */}

                            <td className="p-4">

                                <OrderStatusBadge
                                    status={order.status}
                                />

                            </td>


                            {/* Order date */}

                            <td className="p-4 text-neutral-500">

                                {new Date(
                                    order.created_at
                                ).toLocaleDateString()}

                            </td>


                            {/* Actions */}

                            <td className="p-4">

                                <div className="flex items-center gap-2">

                                    <button
                                        type="button"
                                        onClick={() => onOpen(order.id)}
                                        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs hover:bg-neutral-100"
                                    >

                                        <Eye size={16} />

                                        View

                                    </button>

                                    <OrderStatusActions
                                        order={order}
                                        busy={busy}
                                        onUpdate={onUpdate}
                                    />

                                </div>

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}