import uuid

from datetime import timedelta
from unittest.mock import patch

from django.db import transaction
from django.utils import timezone

from rest_framework.exceptions import ValidationError

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation,
)

from apps.shop.services import cancel_order

from apps.shop.reservation_service import (
    get_available_quantity,
    release_cancelled_order_stock,
)

from apps.shop.payment_initiation import (
    prepare_khqr_payment,
    _claim_qr_request,
)


def create_test_order(account, product):

    order = Order.objects.create(
        account=account,
        order_key=uuid.uuid4(),
        request_hash=uuid.uuid4().hex * 2,
        name=account.name,
        phone='010000000',
        address='Test address',
        fulfillment=Order.Fulfillment.DELIVERY,
        payment_method=Order.PaymentMethod.KHQR,
        total=product.selling_price,
    )

    OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=1,
        unit_price=product.selling_price,
        total=product.selling_price,
    )

    return order


def run_tests():

    account = ShopAccount.objects.filter(
        is_active=True
    ).first()

    product = next(
        (
            product
            for product in Product.objects.filter(
                is_active=True,
                stock_quantity__gte=1,
                selling_price__gt=0,
            )
            if get_available_quantity(product) >= 1
        ),
        None,
    )

    assert account is not None, 'No active customer.'
    assert product is not None, 'No available product.'

    original_stock = product.stock_quantity
    original_available = get_available_quantity(product)

    print('Product:', product.name)

    # Test 1: Prepare payment locally
    order = create_test_order(account, product)

    prepare_khqr_payment(account, order.id)

    payment = OnlinePayment.objects.get(order=order)

    assert payment.status == OnlinePayment.Status.CREATED

    assert get_available_quantity(product) == (
        original_available - 1
    )

    print('Local payment preparation: PASSED')

    # Test 2: Cancel before sending QR request
    cancel_order(account, order.id)

    order.refresh_from_db()
    payment.refresh_from_db()

    assert order.status == Order.Status.CANCELLED
    assert payment.status == OnlinePayment.Status.CANCELLED

    print('Cancellation before QR request: PASSED')

    # Test 3: Check reservation release
    reservation = StockReservation.objects.get(
        order_item__order=order
    )

    assert reservation.status == (
        StockReservation.Status.RELEASED
    )

    assert get_available_quantity(product) == (
        original_available
    )

    print('Reserved stock release: PASSED')

    # Test 4: Physical stock must not change
    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    print('Physical stock protection: PASSED')

    # Test 5: Duplicate cancellation
    cancel_order(account, order.id)

    assert release_cancelled_order_stock(order.id) == 0

    print('Duplicate cancellation protection: PASSED')

    # Test 6: Payment request already initiated
    second_order = create_test_order(account, product)

    prepare_khqr_payment(account, second_order.id)

    _claim_qr_request(account, second_order.id)

    second_payment = OnlinePayment.objects.get(
        order=second_order
    )

    assert second_payment.status == (
        OnlinePayment.Status.PENDING
    )

    assert second_payment.request_started_at is not None

    try:

        cancel_order(account, second_order.id)

    except ValidationError as error:

        assert 'payment' in error.detail

        print('Initiated payment cancellation: BLOCKED')

    else:

        raise AssertionError(
            'Initiated payment cancellation was allowed.'
        )

    # Test 7: Local expiration is not proof of non-payment
    second_payment.expires_at = (
        timezone.now() - timedelta(minutes=1)
    )

    second_payment.save(
        update_fields=['expires_at']
    )

    try:

        cancel_order(account, second_order.id)

    except ValidationError as error:

        assert 'payment' in error.detail

        print('Unverified expired payment cancellation: BLOCKED')

    else:

        raise AssertionError(
            'Unverified payment cancellation was allowed.'
        )

    # Test 8: Protect uncertain payment reservations
    second_order.refresh_from_db()

    assert second_order.status == Order.Status.PENDING

    reservation = StockReservation.objects.get(
        order_item__order=second_order
    )

    assert reservation.status == (
        StockReservation.Status.ACTIVE
    )

    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    assert get_available_quantity(product) == (
        original_available - 1
    )

    print('Uncertain payment reservation protection: PASSED')

    print('ALL KHQR CANCELLATION TESTS: PASSED')


# Run offline tests and roll back database changes
with transaction.atomic():

    try:

        with patch(
            'requests.post',
            side_effect=AssertionError(
                'Real payment request is not allowed in this test.'
            ),
        ) as mocked_request:

            run_tests()

            mocked_request.assert_not_called()

    finally:

        transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')