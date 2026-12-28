import uuid

from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework.exceptions import (
    ValidationError,
    PermissionDenied
)

from apps.core.permissions import manager
from apps.products.models import Product
from apps.payments.models import Payment

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation
)

from apps.shop.services import (
    place_order,
    update_status
)

from apps.shop.reservation_service import (
    reserve_order_stock,
    get_available_quantity
)

from apps.shop.payment_service import record_verified_payment


def get_test_data():

    actor = next(
        (
            user for user in get_user_model().objects.filter(
                is_active=True
            )
            if manager(user)
        ),
        None
    )

    account = ShopAccount.objects.filter(
        is_active=True,
        customer__is_active=True
    ).first()

    if account is None:
        account = ShopAccount.objects.filter(
            is_active=True,
            customer__isnull=True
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

    assert actor is not None, 'No active manager.'
    assert account is not None, 'No active customer.'
    assert product is not None, 'No available product.'

    return actor, account, product


def test_khqr_workflow():

    actor, account, product = get_test_data()

    original_stock = product.stock_quantity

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
        discount=Decimal('0.00'),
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

    reserve_order_stock(order.id)

    payment = OnlinePayment.objects.create(
        order=order,
        transaction_id=uuid.uuid4().hex[:20],
        amount=order.total,
        currency='USD',
        status=OnlinePayment.Status.PENDING
    )

    # Unpaid orders cannot be confirmed
    try:
        update_status(
            order.id,
            Order.Status.CONFIRMED,
            actor
        )

    except ValidationError as error:
        assert 'payment' in error.detail

        print('Unpaid order confirmation: BLOCKED')

    else:
        raise AssertionError('Unpaid order was confirmed.')


    # Simulate verified payment
    with patch(
        'apps.shop.payment_service.verify_sandbox_payment',
        return_value={
            'transaction_id': payment.transaction_id,
            'amount': payment.amount,
            'currency': 'USD',
            'provider_reference': 'TEST123456'
        }
    ):
        record_verified_payment(payment.id)


    # Reject unauthorized status changes
    try:
        update_status(
            order.id,
            Order.Status.CONFIRMED,
            None
        )

    except PermissionDenied:
        print('Unauthorized order management: BLOCKED')

    else:
        raise AssertionError('Unauthorized access allowed.')


    # Paid orders cannot be cancelled without reconciliation
    try:
        update_status(
            order.id,
            Order.Status.CANCELLED,
            actor
        )

    except ValidationError:
        print('Paid order cancellation: BLOCKED')

    else:
        raise AssertionError('Paid order was cancelled.')

    order.refresh_from_db()

    assert order.status == Order.Status.PENDING


    # Confirm paid order
    order = update_status(
        order.id,
        Order.Status.CONFIRMED,
        actor
    )

    assert order.status == Order.Status.CONFIRMED

    print('KHQR confirmed: PASSED')


    # Dispatch order
    order = update_status(
        order.id,
        Order.Status.OUT_FOR_DELIVERY,
        actor
    )

    assert order.status == Order.Status.OUT_FOR_DELIVERY

    print('KHQR out for delivery: PASSED')


    # Complete order
    order = update_status(
        order.id,
        Order.Status.COMPLETED,
        actor
    )

    assert order.status == Order.Status.COMPLETED
    assert order.sale_id is not None

    sale_id = order.sale_id

    payment_record = Payment.objects.get(
        sale_id=sale_id
    )

    assert payment_record.method == Payment.Method.KHQR

    print('KHQR completed: PASSED')


    # Verify stock
    product.refresh_from_db()

    assert product.stock_quantity == original_stock - 1

    reservation = StockReservation.objects.get(
        order_item=item
    )

    assert reservation.status == StockReservation.Status.CONSUMED

    print('KHQR inventory update: PASSED')


    # Confirm duplicate completion does not create another sale
    order = update_status(
        order.id,
        Order.Status.COMPLETED,
        actor
    )

    product.refresh_from_db()

    assert order.sale_id == sale_id
    assert product.stock_quantity == original_stock - 1

    print('Duplicate order completion: PASSED')


def test_cash_workflow():

    actor, account, product = get_test_data()

    original_stock = product.stock_quantity

    order, created = place_order(
        account,
        {
            'order_key': uuid.uuid4(),
            'name': account.name,
            'phone': '010000000',
            'address': 'Test address',
            'fulfillment': Order.Fulfillment.DELIVERY,
            'payment_method': Order.PaymentMethod.CASH,
            'items': [
                {
                    'product': product.id,
                    'quantity': 1
                }
            ]
        }
    )

    assert created is True

    order = update_status(
        order.id,
        Order.Status.CONFIRMED,
        actor
    )

    assert order.status == Order.Status.CONFIRMED

    order = update_status(
        order.id,
        Order.Status.OUT_FOR_DELIVERY,
        actor
    )

    assert order.status == Order.Status.OUT_FOR_DELIVERY

    order = update_status(
        order.id,
        Order.Status.COMPLETED,
        actor
    )

    assert order.status == Order.Status.COMPLETED

    payment = Payment.objects.get(sale_id=order.sale_id)

    assert payment.method == Payment.Method.CASH

    product.refresh_from_db()

    assert product.stock_quantity == original_stock - 1

    print('Existing cash order workflow: PASSED')


with transaction.atomic():
    try:
        test_khqr_workflow()
    finally:
        transaction.set_rollback(True)


with transaction.atomic():
    try:
        test_cash_workflow()
    finally:
        transaction.set_rollback(True)


print('ALL ORDER WORKFLOW TESTS: PASSED')
print('Test completed. Database changes rolled back.')