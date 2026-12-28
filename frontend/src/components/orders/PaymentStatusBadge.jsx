import {
    CheckCircle,
    Clock,
    AlertCircle,
    XCircle,
    Circle
} from 'lucide-react';


const statuses = {

    UNPAID: {
        label: 'Unpaid',
        color: 'bg-amber-50 text-amber-700',
        icon: Clock
    },

    NOT_STARTED: {
        label: 'Not started',
        color: 'bg-neutral-100 text-neutral-600',
        icon: Circle
    },

    CREATED: {
        label: 'Awaiting payment',
        color: 'bg-amber-50 text-amber-700',
        icon: Clock
    },

    PENDING: {
        label: 'Payment pending',
        color: 'bg-blue-50 text-blue-700',
        icon: Clock
    },

    PAID: {
        label: 'Paid',
        color: 'bg-green-50 text-green-700',
        icon: CheckCircle
    },

    FAILED: {
        label: 'Failed',
        color: 'bg-red-50 text-red-700',
        icon: XCircle
    },

    EXPIRED: {
        label: 'Expired',
        color: 'bg-orange-50 text-orange-700',
        icon: Clock
    },

    REVIEW: {
        label: 'Requires review',
        color: 'bg-orange-50 text-orange-700',
        icon: AlertCircle
    },

    REFUNDED: {
        label: 'Refunded',
        color: 'bg-purple-50 text-purple-700',
        icon: Circle
    },

    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-neutral-100 text-neutral-600',
        icon: XCircle
    }

};


export default function PaymentStatusBadge({
    status,
    method
}) {

    const config = statuses[status] || {

        label: 'Unknown',
        color: 'bg-neutral-100 text-neutral-600',
        icon: AlertCircle

    };

    const Icon = config.icon;

    const label =
        status === 'PAID' && method === 'KHQR'
            ? 'Verified'
            : config.label;

    return (

        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${config.color}`}>

            <Icon size={13} />

            {label}

        </span>

    );

}