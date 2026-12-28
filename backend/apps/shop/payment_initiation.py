import uuid

from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from rest_framework.exceptions import (
    ValidationError,
    PermissionDenied,
    NotFound
)

from .models import (
    ShopAccount,
    Order,
    OnlinePayment,
    StockReservation
)

from .reservation_service import reserve_order_stock

from .payway_service import get_payway_credentials

from .payway_client import (
    request_khqr,
    validate_checkout_url,
    PayWayRequestError
)


QR_LIFETIME_MINUTES = 10


# Find and lock a customer's KHQR order
def _locked_order(account, order_id, pending_only=True):

    if (
        not getattr(account, 'pk', None)
        or not ShopAccount.objects.filter(
            pk=account.pk,
            is_active=True
        ).exists()
    ):

        raise PermissionDenied(
            'Customer sign-in required.'
        )

    order = Order.objects.select_for_update().filter(
        pk=order_id,
        account_id=account.pk
    ).first()

    if order is None:

        raise NotFound('Order not found.')

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise ValidationError({
            'payment_method': 'This is not a KHQR order.'
        })

    if order.total <= 0:

        raise ValidationError({
            'total': 'Invalid payment amount.'
        })

    if pending_only and order.status != Order.Status.PENDING:

        raise ValidationError({
            'status': 'Order is not awaiting payment.'
        })

    return order


# Validate local payment information
def _validate_payment(payment, order):

    if (
        payment.order_id != order.id
        or payment.amount != order.total
        or payment.currency != 'USD'
        or payment.provider != 'PAYWAY'
        or payment.environment != 'SANDBOX'
    ):

        raise ValidationError({
            'payment': 'Payment details do not match the order.'
        })


# Verify active stock reservations
def _validate_reservations(order):

    item_ids = set(
        order.items.values_list('id', flat=True)
    )

    reserved_ids = set(
        StockReservation.objects.select_for_update().filter(
            order_item_id__in=item_ids,
            status=StockReservation.Status.ACTIVE
        ).order_by('pk').values_list(
            'order_item_id',
            flat=True
        )
    )

    if not item_ids or item_ids != reserved_ids:

        raise ValidationError({
            'stock': 'Active stock reservations are missing.'
        })


# Prepare local payment without contacting PayWay
@transaction.atomic
def prepare_khqr_payment(account, order_id):

    order = _locked_order(
        account,
        order_id
    )

    previous = OnlinePayment.objects.select_for_update().filter(
        order_id=order.id
    ).first()

    # Prevent duplicate payment creation
    if previous:

        _validate_payment(previous, order)

        _validate_reservations(order)

        return previous, False

    # Reserve products
    reserve_order_stock(order.id)

    _validate_reservations(order)

    # Create a unique transaction
    payment = OnlinePayment.objects.create(
        order=order,
        transaction_id=uuid.uuid4().hex[:20],
        provider='PAYWAY',
        environment='SANDBOX',
        amount=order.total,
        currency='USD',
        status=OnlinePayment.Status.CREATED
    )

    return payment, True


# Claim the QR request before contacting PayWay
@transaction.atomic
def _claim_qr_request(account, order_id):

    payment, _ = prepare_khqr_payment(
        account,
        order_id
    )

    now = timezone.now()

    # Return existing paid transaction
    if payment.status == OnlinePayment.Status.PAID:

        return payment, False

    # Reuse an existing valid QR page
    if payment.status == OnlinePayment.Status.PENDING:

        if (
            payment.checkout_url
            and payment.request_started_at
            and payment.expires_at
            and payment.expires_at > now
        ):

            validate_checkout_url(
                payment.checkout_url
            )

            return payment, False

        raise ValidationError({
            'payment':
                'A payment attempt already exists. '
                'Check its status before trying again.'
        })

    if (
        payment.status != OnlinePayment.Status.CREATED
        or payment.request_started_at
        or payment.checkout_url
    ):

        raise ValidationError({
            'payment': 'Payment requires manual review.'
        })

    # Mark request as started
    payment.status = OnlinePayment.Status.PENDING

    payment.request_started_at = now

    payment.expires_at = now + timedelta(
        minutes=QR_LIFETIME_MINUTES
    )

    payment.save(
        update_fields=[
            'status',
            'request_started_at',
            'expires_at',
            'updated_at'
        ]
    )

    return payment, True


# Capture transaction identity
def _payment_identity(payment):

    return (
        payment.id,
        payment.order_id,
        payment.transaction_id,
        payment.amount,
        payment.currency,
        payment.provider,
        payment.environment,
        payment.request_started_at,
        payment.expires_at
    )


# Save validated QR response
@transaction.atomic
def _save_checkout_url(account, original, checkout_url):

    order = _locked_order(
        account,
        original.order_id,
        pending_only=False
    )

    payment = OnlinePayment.objects.select_for_update().get(
        pk=original.id
    )

    _validate_payment(payment, order)

    if _payment_identity(payment) != _payment_identity(original):

        raise ValidationError({
            'payment': 'Payment details changed during processing.'
        })

    # Payment might already have been verified
    if payment.status == OnlinePayment.Status.PAID:

        return payment

    if (
        payment.status != OnlinePayment.Status.PENDING
        or order.status != Order.Status.PENDING
    ):

        raise ValidationError({
            'payment': 'Payment requires manual review.'
        })

    _validate_reservations(order)

    if (
        not payment.expires_at
        or payment.expires_at <= timezone.now()
    ):

        raise ValidationError({
            'payment': 'Payment window expired. Review required.'
        })

    checkout_url = validate_checkout_url(
        checkout_url
    )

    if (
        payment.checkout_url
        and payment.checkout_url != checkout_url
    ):

        raise ValidationError({
            'payment': 'Conflicting checkout URL.'
        })

    payment.checkout_url = checkout_url

    payment.save(
        update_fields=[
            'checkout_url',
            'updated_at'
        ]
    )

    return payment


# Request hosted KHQR payment from PayWay
def initiate_khqr_payment(account, order_id):

    # Keep sandbox disabled until credentials are available
    if not getattr(
        settings,
        'PAYWAY_SANDBOX_ENABLED',
        False
    ):

        raise ValidationError({
            'payment_method':
                'KHQR payment is not enabled yet.'
        })

    # Never contact PayWay inside an open database transaction
    if (
        transaction.get_connection().in_atomic_block
        or not transaction.get_autocommit()
    ):

        raise RuntimeError(
            'KHQR initiation requires autocommit mode.'
        )

    # Check credentials before claiming the transaction
    get_payway_credentials()

    payment, claimed = _claim_qr_request(
        account,
        order_id
    )

    # Do not generate another QR for the same payment
    if not claimed:

        return payment, False

    try:

        response = request_khqr(
            transaction_id=payment.transaction_id,
            amount=payment.amount
        )

        checkout_url = validate_checkout_url(
            response.get('checkout_qr_url')
        )

    except PayWayRequestError:

        # Keep payment pending because the result may be uncertain
        raise ValidationError({
            'payment':
                'Unable to confirm QR generation. '
                'Check payment status before trying again.'
        }) from None

    payment = _save_checkout_url(
        account,
        payment,
        checkout_url
    )

    return payment, True