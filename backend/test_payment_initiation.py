import uuid

from datetime import timedelta
from unittest.mock import patch

from django.db import transaction
from django.test import override_settings
from django.utils import timezone

from rest_framework.exceptions import ValidationError

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation
)

from apps.shop.reservation_service import get_available_quantity

from apps.shop.payment_initiation import (
    prepare_khqr_payment,
    initiate_khqr_payment,
    _claim_qr_request,
    _save_checkout_url
)

from apps.shop.payway_client import PayWayRequestError


def run_test():

    account = ShopAccount.objects.filter(
        is_active=True
    ).first()

    product = next(
        (
            product for product in Product.objects.filter(
                is_active=True,
                stock_quantity__gte=1,
                selling_price__gt=0
            )
            if get_available_quantity(product) >= 1
        ),
        None
    )

    assert account is not None, 'No active customer.'
    assert product is not None, 'No available product.'

    original_stock = product.stock_quantity

    original_available = get_available_quantity(product)


    # Create temporary KHQR order
    order = Order.objects.create(
        account=account,
        order_key=uuid.uuid4(),
        request_hash='0' * 64,
        name=account.name,
        phone='010000000',
        address='Test address',
        fulfillment=Order.Fulfillment.DELIVERY,
        payment_method=Order.PaymentMethod.KHQR,
        status=Order.Status.PENDING,
        total=product.selling_price
    )

    item = OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=1,
        unit_price=product.selling_price,
        total=product.selling_price
    )


    # Prepare payment
    payment, created = prepare_khqr_payment(
        account,
        order.id
    )

    assert created is True
    assert payment.status == OnlinePayment.Status.CREATED
    assert payment.amount == order.total
    assert len(payment.transaction_id) <= 20
    assert not payment.checkout_url

    print('Payment preparation: PASSED')


    # Verify stock reservation
    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    assert (
        get_available_quantity(product)
        == original_available - 1
    )

    print('Stock reservation: PASSED')


    # Prevent duplicate payment creation
    repeated, created_again = prepare_khqr_payment(
        account,
        order.id
    )

    assert created_again is False
    assert repeated.id == payment.id

    assert (
        repeated.transaction_id
        == payment.transaction_id
    )

    print('Duplicate payment creation: BLOCKED')


    # Claim QR request
    payment, claimed = _claim_qr_request(
        account,
        order.id
    )

    assert claimed is True
    assert payment.status == OnlinePayment.Status.PENDING
    assert payment.request_started_at is not None
    assert payment.expires_at is not None

    print('QR request claim: PASSED')


    # Reject duplicate QR requests
    try:

        _claim_qr_request(
            account,
            order.id
        )

    except ValidationError:

        print('Duplicate QR request: BLOCKED')

    else:

        raise AssertionError(
            'Duplicate QR request was allowed.'
        )


    # Reject untrusted checkout URL
    try:

        _save_checkout_url(
            account,
            payment,
            'https://example.com/fake-payment'
        )

    except PayWayRequestError:

        print('Untrusted checkout URL: BLOCKED')

    else:

        raise AssertionError(
            'Untrusted checkout URL accepted.'
        )


    # Simulate successful QR generation
    checkout_url = (
        'https://qrapi.payway.com.kh/test-only'
    )

    payment = _save_checkout_url(
        account,
        payment,
        checkout_url
    )

    assert payment.checkout_url == checkout_url
    assert payment.status == OnlinePayment.Status.PENDING

    print('Checkout URL recording: PASSED')


    # Reuse existing QR
    repeated, claimed_again = _claim_qr_request(
        account,
        order.id
    )

    assert claimed_again is False
    assert repeated.id == payment.id
    assert repeated.checkout_url == checkout_url

    print('Existing QR reuse: PASSED')


    # Simulate local expiration
    payment.expires_at = timezone.now() - timedelta(
        minutes=1
    )

    payment.save(
        update_fields=['expires_at']
    )

    try:

        _claim_qr_request(
            account,
            order.id
        )

    except ValidationError:

        print('Expired QR request: BLOCKED')

    else:

        raise AssertionError(
            'Expired QR was reused.'
        )


    # Protect reserved stock
    reservation = StockReservation.objects.get(
        order_item=item
    )

    assert (
        reservation.status
        == StockReservation.Status.ACTIVE
    )

    print('Uncertain payment stock protection: PASSED')


    # Ensure actual PayWay integration is disabled
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=False
    ):

        try:

            initiate_khqr_payment(
                account,
                order.id
            )

        except ValidationError:

            print('Disabled PayWay integration: BLOCKED')

        else:

            raise AssertionError(
                'Disabled PayWay integration was allowed.'
            )


    print('ALL PAYMENT INITIATION TESTS: PASSED')


# Run test safely and roll back database changes
with transaction.atomic():

    try:

        with patch(
            'apps.shop.payment_initiation.request_khqr',
            side_effect=AssertionError(
                'Unexpected PayWay request.'
            )
        ) as mocked:

            run_test()

            mocked.assert_not_called()

    finally:

        transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')