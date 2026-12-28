import { Search, X } from 'lucide-react';


export default function OrderFilters({
    search,
    setSearch,
    status,
    paymentMethod,
    onStatusChange,
    onPaymentMethodChange,
    onSearch,
    onClear
}) {

    const fieldClass = `
        rounded-lg border border-neutral-300
        bg-white px-4 py-3 text-sm
        outline-none focus:border-teal-600
    `;

    return (

        <form
            onSubmit={event => {
                event.preventDefault();
                onSearch();
            }}
            className="flex flex-wrap items-center gap-3"
        >

            {/* Search */}

            <div className="relative min-w-48 flex-1">

                <Search
                    size={18}
                    className="absolute left-3 top-3.5 text-neutral-400"
                />

                <input
                    value={search}
                    onChange={event =>
                        setSearch(event.target.value)
                    }
                    placeholder="Order ID, customer name, phone..."
                    className={`${fieldClass} w-full pl-10`}
                />

            </div>

            {/* Order status filter */}

            <select
                value={status}
                onChange={event =>
                    onStatusChange(event.target.value)
                }
                aria-label="Filter by order status"
                className={fieldClass}
            >

                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="OUT_FOR_DELIVERY">
                    Out for Delivery
                </option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>

            </select>

            {/* Payment method filter */}

            <select
                value={paymentMethod}
                onChange={event =>
                    onPaymentMethodChange(event.target.value)
                }
                aria-label="Filter by payment method"
                className={fieldClass}
            >

                <option value="">All Methods</option>
                <option value="CASH">Cash</option>
                <option value="KHQR">ABA KHQR</option>

            </select>

            <button
                type="submit"
                className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-medium text-white"
            >

                Search

            </button>

            <button
                type="button"
                onClick={onClear}
                className="flex items-center gap-2 rounded-lg border px-4 py-3 text-sm"
            >

                <X size={16} />

                Clear

            </button>

        </form>

    );

}