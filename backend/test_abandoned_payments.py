import uuid

from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.db import transaction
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

from apps.shop.reservation_service import (
    get_available_quantity
)

from apps.shop.management.commands import (
    cleanup_abandoned_payments as cleanup
)


def create_test_order(account, product, created_at=None):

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

    payment = OnlinePayment.objects.get(
        order=order
    )

    # Backdate temporary test records
    if created_at:

        Order.objects.filter(
            pk=order.id
        ).update(
            created_at=created_at
        )

        OnlinePayment.objects.filter(
            pk=payment.id
        ).update(
            created_at=created_at
        )

    return order, payment


def run_tests():

    account = ShopAccount.objects.filter(
        is_active=True
    ).first()

    product = next(
        (
            product
            for product in Product.objects.filter(
                is_active=True,
                stock_quantity__gte=4,
                selling_price__gt=0
            )
            if get_available_quantity(product) >= 4
        ),
        None
    )

    assert account is not None, 'No active customer.'

    assert product is not None, (
        'A product with at least four available units is required.'
    )

    original_stock = product.stock_quantity

    original_available = get_available_quantity(product)

    now = timezone.now()

    cutoff = now - timedelta(minutes=30)

    old_time = now - timedelta(minutes=60)

    print('Product:', product.name)

    # Create an abandoned payment
    abandoned, abandoned_payment = create_test_order(
        account,
        product,
        old_time
    )

    # Create a recent payment
    recent, recent_payment = create_test_order(
        account,
        product
    )

    # Create an initiated but expired payment
    pending, pending_payment = create_test_order(
        account,
        product,
        old_time
    )

    _claim_qr_request(
        account,
        pending.id
    )

    OnlinePayment.objects.filter(
        pk=pending_payment.id
    ).update(
        request_started_at=old_time,
        expires_at=now - timedelta(minutes=1)
    )

    # Create a temporary simulated paid record
    paid, paid_payment = create_test_order(
        account,
        product,
        old_time
    )

    _claim_qr_request(
        account,
        paid.id
    )

    OnlinePayment.objects.filter(
        pk=paid_payment.id
    ).update(
        status=OnlinePayment.Status.PAID,
        provider_reference='OFFLINE_TEST_APPROVAL',
        verified_at=now
    )

    test_order_ids = [
        abandoned.id,
        recent.id,
        pending.id,
        paid.id
    ]

    # Test 1: Correct eligibility
    eligible_ids = set(
        cleanup.eligible_payments(
            cutoff
        ).filter(
            order_id__in=test_order_ids
        ).values_list(
            'order_id',
            flat=True
        )
    )

    assert eligible_ids == {abandoned.id}

    print('Abandoned payment detection: PASSED')

    # Test 2: Protect recent orders
    assert cleanup.cancel_abandoned_order(
        recent.id,
        cutoff
    ) is False

    print('Recent payment protection: PASSED')

    # Test 3: Protect uncertain payments
    assert cleanup.cancel_abandoned_order(
        pending.id,
        cutoff
    ) is False

    print('Initiated expired payment protection: PASSED')

    # Test 4: Protect paid orders
    assert cleanup.cancel_abandoned_order(
        paid.id,
        cutoff
    ) is False

    print('Paid order protection: PASSED')

    # Restrict management command to test orders only
    original_eligible = cleanup.eligible_payments

    def test_eligible_payments(cutoff):

        return original_eligible(
            cutoff
        ).filter(
            order_id__in=test_order_ids
        )

    with patch.object(
        cleanup,
        'eligible_payments',
        side_effect=test_eligible_payments
    ):

        # Test 5: Preview mode
        output = StringIO()

        call_command(
            'cleanup_abandoned_payments',
            minutes=30,
            stdout=output
        )

        assert 'PREVIEW MODE' in output.getvalue()

        abandoned.refresh_from_db()

        assert abandoned.status == Order.Status.PENDING

        print('Preview mode protection: PASSED')

        # Test 6: Apply cleanup to temporary test orders
        output = StringIO()

        call_command(
            'cleanup_abandoned_payments',
            minutes=30,
            apply=True,
            stdout=output
        )

        assert 'Cancelled: 1' in output.getvalue()

        abandoned.refresh_from_db()

        abandoned_payment.refresh_from_db()

        assert abandoned.status == Order.Status.CANCELLED

        assert abandoned_payment.status == (
            OnlinePayment.Status.CANCELLED
        )

        print('Abandoned payment cancellation: PASSED')

    # Test 7: Check stock reservation release
    reservation = StockReservation.objects.get(
        order_item__order=abandoned
    )

    assert reservation.status == (
        StockReservation.Status.RELEASED
    )

    print('Abandoned reservation release: PASSED')

    # Test 8: Protect all other reservations
    for order in (recent, pending, paid):

        order.refresh_from_db()

        assert order.status == Order.Status.PENDING

        reservation = StockReservation.objects.get(
            order_item__order=order
        )

        assert reservation.status == (
            StockReservation.Status.ACTIVE
        )

    print('Other reservations protection: PASSED')

    # Test 9: Physical stock protection
    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    assert get_available_quantity(product) == (
        original_available - 3
    )

    print('Physical stock protection: PASSED')

    # Test 10: Duplicate cleanup protection
    assert cleanup.cancel_abandoned_order(
        abandoned.id,
        cutoff
    ) is False

    print('Duplicate cleanup protection: PASSED')

    print('ALL ABANDONED PAYMENT TESTS: PASSED')


# Run offline tests with rollback protection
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