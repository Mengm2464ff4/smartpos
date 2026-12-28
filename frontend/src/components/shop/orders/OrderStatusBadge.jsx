const statuses = {

    PENDING: {
        label: 'Pending',
        color: 'bg-amber-50 text-amber-700'
    },

    CONFIRMED: {
        label: 'Confirmed',
        color: 'bg-blue-50 text-blue-700'
    },

    OUT_FOR_DELIVERY: {
        label: 'Out for delivery',
        color: 'bg-purple-50 text-purple-700'
    },

    COMPLETED: {
        label: 'Completed',
        color: 'bg-green-50 text-green-700'
    },

    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-red-50 text-red-700'
    }

};


export default function OrderStatusBadge({ status }) {

    const item = statuses[status] || {
        label: status,
        color: 'bg-neutral-100 text-neutral-600'
    };

    return (

        <span
            className={`
                inline-flex rounded-full
                px-3 py-1.5 text-xs font-medium
                ${item.color}
            `}
        >

            {item.label}

        </span>

    );

}