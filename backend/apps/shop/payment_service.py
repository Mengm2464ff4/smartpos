from django.db import transaction
from django.utils import timezone

from .models import (
    Order,
    OnlinePayment,
    StockReservation
)

from .payment_verification import (
    verify_sandbox_payment,
    PaymentVerificationError
)


# Validate order and payment information
def validate_payment_record(payment, order):

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise PaymentVerificationError(
            'This order does not use KHQR payment.'
        )

    if payment.provider != 'PAYWAY':

        raise PaymentVerificationError(
            'Invalid payment provider.'
        )

    if payment.environment != 'SANDBOX':

        raise PaymentVerificationError(
            'Only sandbox payments are supported.'
        )

    if payment.currency != 'USD':

        raise PaymentVerificationError(
            'Unsupported payment currency.'
        )

    if payment.amount <= 0 or payment.amount != order.total:

        raise PaymentVerificationError(
            'Payment amount does not match order total.'
        )

    if order.status != Order.Status.PENDING or order.sale_id:

        raise PaymentVerificationError(
            'Order requires manual reconciliation.'
        )


# Capture payment information
def payment_snapshot(payment):

    return (
        payment.order_id,
        payment.transaction_id,
        payment.amount,
        payment.currency,
        payment.provider,
        payment.environment
    )


# Validate previously recorded payment
def validate_recorded_payment(payment):

    if not payment.verified_at or not payment.provider_reference:

        raise PaymentVerificationError(
            'Payment verification information is missing.'
        )


# Record a verified payment
def record_verified_payment(payment_id):

    payment = OnlinePayment.objects.select_related(
        'order'
    ).get(
        pk=payment_id
    )

    validate_payment_record(payment, payment.order)

    # Prevent duplicate payment processing
    if payment.status == OnlinePayment.Status.PAID:

        validate_recorded_payment(payment)

        return payment, False

    if payment.status not in (
        OnlinePayment.Status.CREATED,
        OnlinePayment.Status.PENDING
    ):

        raise PaymentVerificationError(
            'Payment requires manual reconciliation.'
        )

    snapshot = payment_snapshot(payment)

    # Verify payment with PayWay
    verified = verify_sandbox_payment(payment)

    # Protect database updates
    with transaction.atomic():

        order = Order.objects.select_for_update().get(
            pk=snapshot[0]
        )

        payment = OnlinePayment.objects.select_for_update().get(
            pk=payment_id
        )

        if payment_snapshot(payment) != snapshot:

            raise PaymentVerificationError(
                'Payment details changed during verification.'
            )

        validate_payment_record(payment, order)

        # Prevent concurrent duplicate recording
        if payment.status == OnlinePayment.Status.PAID:

            validate_recorded_payment(payment)

            if payment.provider_reference != verified['provider_reference']:

                raise PaymentVerificationError(
                    'Payment reference conflict.'
                )

            return payment, False

        if payment.status not in (
            OnlinePayment.Status.CREATED,
            OnlinePayment.Status.PENDING
        ):

            raise PaymentVerificationError(
                'Invalid payment status.'
            )

        # Verify approved payment details
        if (
            verified['transaction_id'] != payment.transaction_id
            or verified['amount'] != payment.amount
            or verified['currency'] != payment.currency
        ):

            raise PaymentVerificationError(
                'Verified payment details do not match.'
            )

        # Ensure stock is still reserved
        item_ids = set(
            order.items.values_list('id', flat=True)
        )

        reservations = list(
            StockReservation.objects.select_for_update().filter(
                order_item_id__in=item_ids
            ).order_by('pk')
        )

        reserved_item_ids = {
            reservation.order_item_id
            for reservation in reservations
            if reservation.status == StockReservation.Status.ACTIVE
        }

        if not item_ids or reserved_item_ids != item_ids:

            raise PaymentVerificationError(
                'Stock reservation is missing. Manual review required.'
            )

        # Record successful payment
        payment.status = OnlinePayment.Status.PAID

        payment.provider_reference = (
            verified['provider_reference']
        )

        payment.verified_at = timezone.now()

        payment.save(
            update_fields=[
                'status',
                'provider_reference',
                'verified_at',
                'updated_at'
            ]
        )

        return payment, True
