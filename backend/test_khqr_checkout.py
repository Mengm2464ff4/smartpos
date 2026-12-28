import uuid

from unittest.mock import patch

from django.db import transaction
from django.test import override_settings

from rest_framework.exceptions import ValidationError

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OnlinePayment,
    StockReservation,
)

from apps.shop.services import place_order, cancel_order

from apps.shop.reservation_service import (
    get_available_quantity,
)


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
    print('Physical stock:', original_stock)
    print('Available stock:', original_available)

    # Customer checkout information
    data = {
        'order_key': uuid.uuid4(),
        'name': account.name,
        'phone': '010000000',
        'address': 'Test address',
        'fulfillment': Order.Fulfillment.DELIVERY,
        'payment_method': Order.PaymentMethod.KHQR,
        'items': [
            {
                'product': product.id,
                'quantity': 1,
            }
        ],
    }

    # Test 1: Disabled KHQR checkout
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=False,
        PAYWAY_CHECKOUT_ENABLED=False,
    ):

        try:

            place_order(account, data)

        except ValidationError as error:

            assert 'payment_method' in error.detail

            assert not Order.objects.filter(
                account=account,
                order_key=data['order_key']
            ).exists()

            print('Disabled KHQR checkout: BLOCKED')

        else:

            raise AssertionError(
                'Disabled KHQR checkout was allowed.'
            )

        # Test 2: Existing cash checkout
        cash_data = dict(data)

        cash_data['order_key'] = uuid.uuid4()

        # Test older customers without payment_method
        cash_data.pop('payment_method')

        cash_order, created = place_order(
            account,
            cash_data
        )

        assert created is True

        assert cash_order.payment_method == (
            Order.PaymentMethod.CASH
        )

        assert not OnlinePayment.objects.filter(
            order=cash_order
        ).exists()

        assert not StockReservation.objects.filter(
            order_item__order=cash_order
        ).exists()

        assert get_available_quantity(product) == (
            original_available
        )

        print('Existing cash checkout: PASSED')

    # Test 3: Missing credentials
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=True,
        PAYWAY_CHECKOUT_ENABLED=True,
        PAYWAY_MERCHANT_ID='',
        PAYWAY_API_KEY='',
    ):

        try:

            place_order(account, data)

        except ValidationError as error:

            assert 'payment_method' in error.detail

            print('Missing PayWay credentials: BLOCKED')

        else:

            raise AssertionError(
                'Checkout allowed without credentials.'
            )

    # Enable KHQR temporarily using fake credentials
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=True,
        PAYWAY_CHECKOUT_ENABLED=True,
        PAYWAY_MERCHANT_ID='TEST_MERCHANT',
        PAYWAY_API_KEY='TEST_KEY_ONLY',
    ):

        # Test 4: Create KHQR order
        order, created = place_order(
            account,
            data
        )

        assert created is True
        assert order.status == Order.Status.PENDING

        assert order.payment_method == (
            Order.PaymentMethod.KHQR
        )

        assert order.total == product.selling_price
        assert order.sale_id is None

        print('KHQR order creation: PASSED')

        # Test 5: Payment record creation
        payment = OnlinePayment.objects.get(
            order=order
        )

        assert payment.status == (
            OnlinePayment.Status.CREATED
        )

        assert payment.amount == order.total
        assert payment.currency == 'USD'
        assert payment.request_started_at is None

        print('Online payment preparation: PASSED')

        # Test 6: Stock reservation
        reservation = StockReservation.objects.get(
            order_item__order=order
        )

        assert reservation.status == (
            StockReservation.Status.ACTIVE
        )

        assert get_available_quantity(product) == (
            original_available - 1
        )

        product.refresh_from_db()

        assert product.stock_quantity == original_stock

        print('Automatic stock reservation: PASSED')

        # Test 7: Duplicate order protection
        repeated, created_again = place_order(
            account,
            data
        )

        assert created_again is False
        assert repeated.id == order.id

        assert OnlinePayment.objects.filter(
            order=order
        ).count() == 1

        assert StockReservation.objects.filter(
            order_item__order=order
        ).count() == 1

        print('Duplicate order protection: PASSED')

        # Test 8: Changed request using same key
        changed_data = dict(data)

        changed_data['name'] = 'Different recipient'

        try:

            place_order(account, changed_data)

        except ValidationError as error:

            assert 'order_key' in error.detail

            print('Order key manipulation: BLOCKED')

        else:

            raise AssertionError(
                'Changed order request was allowed.'
            )

        # Test 9: Insufficient stock
        unavailable_data = dict(data)

        unavailable_data['order_key'] = uuid.uuid4()

        unavailable_data['items'] = [
            {
                'product': product.id,
                'quantity': original_available + 1,
            }
        ]

        try:

            place_order(account, unavailable_data)

        except ValidationError as error:

            assert 'items' in error.detail

            assert not Order.objects.filter(
                account=account,
                order_key=unavailable_data['order_key']
            ).exists()

            print('Insufficient stock: BLOCKED')

        else:

            raise AssertionError(
                'Unavailable stock was accepted.'
            )

        # Test 10: Safe cancellation
        cancel_order(account, order.id)

        order.refresh_from_db()
        payment.refresh_from_db()
        reservation.refresh_from_db()
        product.refresh_from_db()

        assert order.status == Order.Status.CANCELLED

        assert payment.status == (
            OnlinePayment.Status.CANCELLED
        )

        assert reservation.status == (
            StockReservation.Status.RELEASED
        )

        assert product.stock_quantity == original_stock

        assert get_available_quantity(product) == (
            original_available
        )

        print('KHQR checkout cancellation: PASSED')

    print('ALL KHQR CHECKOUT TESTS: PASSED')


# Run offline tests and roll back database changes
with transaction.atomic():

    try:

        with patch(
            'requests.post',
            side_effect=AssertionError(
                'Real payment request is not allowed.'
            ),
        ) as mocked_request:

            run_tests()

            mocked_request.assert_not_called()

    finally:

        transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')