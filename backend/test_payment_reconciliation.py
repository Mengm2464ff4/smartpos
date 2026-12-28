import uuid

from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.test import override_settings
from django.utils import timezone

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation
)

from apps.shop.payment_initiation import (
    prepare_khqr_payment,
    _claim_qr_request
)

from apps.shop.payment_verification import (
    PaymentVerificationError
)

from apps.shop.reservation_service import (
    get_available_quantity
)


def create_test_order(account, product, initiated=False):

    order = Order.objects.create(
        account=account,
        order_key=uuid.uuid4(),
        request_hash=uuid.uuid4().hex * 2,
        name=account.name,
        phone='010000000',
        address='Test address',
        fulfillment=Order.Fulfillment.DELIVERY,
        payment_method=Order.PaymentMethod.KHQR,
        total=product.selling_price
    )

    OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=1,
        unit_price=product.selling_price,
        total=product.selling_price
    )

    prepare_khqr_payment(account, order.id)

    if initiated:

        _claim_qr_request(account, order.id)

        OnlinePayment.objects.filter(
            order=order
        ).update(
            request_started_at=(
                timezone.now() - timedelta(minutes=15)
            ),
            expires_at=(
                timezone.now() - timedelta(minutes=5)
            )
        )

    payment = OnlinePayment.objects.get(order=order)

    return order, payment


def reconcile(order_id, apply=False):

    output = StringIO()

    call_command(
        'reconcile_payments',
        order_id=order_id,
        apply=apply,
        stdout=output
    )

    return output.getvalue()


def run_tests():

    account = ShopAccount.objects.filter(
        is_active=True
    ).first()

    product = next(
        (
            product
            for product in Product.objects.filter(
                is_active=True,
                stock_quantity__gte=3,
                selling_price__gt=0
            )
            if get_available_quantity(product) >= 3
        ),
        None
    )

    assert account is not None, 'No active customer.'

    assert product is not None, (
        'A product with three available units is required.'
    )

    original_stock = product.stock_quantity

    original_available = get_available_quantity(product)

    print('Product:', product.name)

    approved_order, approved_payment = create_test_order(
        account,
        product,
        initiated=True
    )

    uncertain_order, uncertain_payment = create_test_order(
        account,
        product,
        initiated=True
    )

    created_order, created_payment = create_test_order(
        account,
        product
    )

    with patch(
        'apps.shop.payment_service.verify_sandbox_payment'
    ) as mocked_verifier:

        # Test 1: Preview mode
        with override_settings(
            PAYWAY_SANDBOX_ENABLED=False
        ):

            output = reconcile(approved_order.id)

            assert 'PREVIEW MODE' in output

            mocked_verifier.assert_not_called()

            approved_payment.refresh_from_db()

            assert approved_payment.status == (
                OnlinePayment.Status.PENDING
            )

            print('Reconciliation preview: PASSED')

            # Test 2: Disabled sandbox protection
            try:

                reconcile(
                    approved_order.id,
                    apply=True
                )

            except CommandError:

                mocked_verifier.assert_not_called()

                print('Disabled sandbox protection: PASSED')

            else:

                raise AssertionError(
                    'Disabled sandbox reconciliation was allowed.'
                )

        # Use fake credentials for offline tests
        with override_settings(
            PAYWAY_SANDBOX_ENABLED=True,
            PAYWAY_MERCHANT_ID='TEST_MERCHANT',
            PAYWAY_API_KEY='TEST_KEY_ONLY'
        ):

            # Test 3: Approved payment recording
            mocked_verifier.return_value = {

                'transaction_id':
                    approved_payment.transaction_id,

                'amount':
                    approved_payment.amount,

                'currency':
                    approved_payment.currency,

                'provider_reference':
                    'OFFLINE_TEST_APPROVAL'

            }

            output = reconcile(
                approved_order.id,
                apply=True
            )

            assert 'Newly verified: 1' in output

            approved_payment.refresh_from_db()

            assert approved_payment.status == (
                OnlinePayment.Status.PAID
            )

            assert approved_payment.verified_at is not None

            assert approved_payment.provider_reference == (
                'OFFLINE_TEST_APPROVAL'
            )

            print('Approved payment reconciliation: PASSED')

            # Test 4: Do not complete the order automatically
            approved_order.refresh_from_db()

            assert approved_order.status == (
                Order.Status.PENDING
            )

            assert approved_order.sale_id is None

            print('Order completion protection: PASSED')

            # Test 5: Duplicate reconciliation protection
            mocked_verifier.reset_mock()

            output = reconcile(
                approved_order.id,
                apply=True
            )

            assert 'No pending payments found.' in output

            mocked_verifier.assert_not_called()

            print('Duplicate reconciliation protection: PASSED')

            # Test 6: Unconfirmed payment
            mocked_verifier.side_effect = (
                PaymentVerificationError(
                    'Payment not yet confirmed.'
                )
            )

            output = reconcile(
                uncertain_order.id,
                apply=True
            )

            assert 'Unresolved: 1' in output

            uncertain_payment.refresh_from_db()

            assert uncertain_payment.status == (
                OnlinePayment.Status.PENDING
            )

            assert uncertain_payment.verified_at is None

            uncertain_order.refresh_from_db()

            assert uncertain_order.status == (
                Order.Status.PENDING
            )

            print('Unconfirmed payment protection: PASSED')

            # Test 7: Uninitiated payment must not be queried
            mocked_verifier.reset_mock()

            output = reconcile(
                created_order.id,
                apply=True
            )

            assert 'No pending payments found.' in output

            mocked_verifier.assert_not_called()

            created_payment.refresh_from_db()

            assert created_payment.status == (
                OnlinePayment.Status.CREATED
            )

            print('Uninitiated payment protection: PASSED')

    # Test 8: Stock reservations remain active
    for order in (
        approved_order,
        uncertain_order,
        created_order
    ):

        reservation = StockReservation.objects.get(
            order_item__order=order
        )

        assert reservation.status == (
            StockReservation.Status.ACTIVE
        )

    print('Stock reservation protection: PASSED')

    # Test 9: Physical stock remains unchanged
    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    assert get_available_quantity(product) == (
        original_available - 3
    )

    print('Physical stock protection: PASSED')

    print('ALL PAYMENT RECONCILIATION TESTS: PASSED')


# Offline test with database rollback
with transaction.atomic():

    try:

        with patch(
            'requests.post',
            side_effect=AssertionError(
                'Real payment requests are not allowed.'
            )
        ) as mocked_request:

            run_tests()

            mocked_request.assert_not_called()

    finally:

        transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')