import uuid

from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework.exceptions import ValidationError

from apps.core.permissions import manager
from apps.products.models import Product
from apps.payments.models import Payment
from apps.sales.services import checkout, refund_item

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation
)

from apps.shop.reservation_service import (
    reserve_order_stock,
    get_available_quantity
)

from apps.shop.payment_service import record_verified_payment

from apps.shop.payment_completion import (
    complete_verified_khqr_order
)


def run_test():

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

    products = [
        product
        for product in Product.objects.filter(
            is_active=True,
            stock_quantity__gte=1,
            selling_price__gte=Decimal('1.01')
        )
        if get_available_quantity(product) >= 1
    ][:2]

    assert actor is not None, 'No active manager found.'
    assert account is not None, 'No active customer found.'
    assert products, 'No available products found.'


    original_stock = {
        product.id: product.stock_quantity
        for product in products
    }

    subtotal = sum(
        (product.selling_price for product in products),
        Decimal('0.00')
    )

    discount = Decimal('1.00')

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
        discount=discount,
        total=subtotal - discount
    )

    # Create order items
    for product in products:

        OrderItem.objects.create(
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
        provider='PAYWAY',
        environment='SANDBOX',
        status=OnlinePayment.Status.PENDING
    )


    # Test unpaid order protection
    try:

        complete_verified_khqr_order(order.id, actor)

    except ValidationError as error:

        assert 'payment' in error.detail

        print('Unverified payment protection: PASSED')

    else:

        raise AssertionError('Unpaid order was completed.')


    # Simulate successful payment verification
    verified = {
        'transaction_id': payment.transaction_id,
        'amount': payment.amount,
        'currency': 'USD',
        'provider_reference': 'TEST-KHQR-123'
    }

    with patch(
        'apps.shop.payment_service.verify_sandbox_payment',
        return_value=verified
    ):

        payment, recorded = record_verified_payment(payment.id)

        assert recorded is True
        assert payment.status == OnlinePayment.Status.PAID

    print('Payment verification recording: PASSED')


    # Simulate manager confirming the test order
    order.status = Order.Status.CONFIRMED

    order.save(update_fields=['status'])


    # Complete verified order
    completed, created = complete_verified_khqr_order(
        order.id,
        actor
    )

    assert created is True
    assert completed.status == Order.Status.COMPLETED
    assert completed.sale_id is not None

    print('KHQR order completion: PASSED')


    # Verify POS sale totals
    sale = completed.sale

    assert sale.subtotal == subtotal
    assert sale.discount == discount
    assert sale.total == order.total

    assert sum(
        (item.net_total for item in sale.items.all()),
        Decimal('0.00')
    ) == sale.total

    print('Sale subtotal:', sale.subtotal)
    print('Discount:', sale.discount)
    print('Sale total:', sale.total)

    print('Sale and discount calculation: PASSED')


    # Verify POS payment
    pos_payment = Payment.objects.get(sale=sale)

    assert pos_payment.method == Payment.Method.KHQR
    assert pos_payment.amount == order.total
    assert pos_payment.received == order.total
    assert pos_payment.change == Decimal('0.00')

    print('POS KHQR payment recording: PASSED')


    # Verify inventory and reserved stock
    for product in products:

        product.refresh_from_db()

        assert product.stock_quantity == original_stock[product.id] - 1

    assert StockReservation.objects.filter(
        order_item__order=order,
        status=StockReservation.Status.CONSUMED
    ).count() == len(products)

    print('Physical stock deduction: PASSED')
    print('Stock reservation consumption: PASSED')


    # Test duplicate completion
    repeated, created_again = complete_verified_khqr_order(
        order.id,
        actor
    )

    assert created_again is False
    assert repeated.sale_id == sale.id

    for product in products:

        product.refresh_from_db()

        assert product.stock_quantity == original_stock[product.id] - 1

    print('Duplicate sale and stock deduction protection: PASSED')


    # Test ordinary POS checkout protection
    try:

        checkout(
            actor=actor,
            data={'method': Payment.Method.KHQR}
        )

    except ValidationError as error:

        assert 'method' in error.detail

        print('Unverified POS KHQR checkout: BLOCKED')

    else:

        raise AssertionError('Unverified KHQR checkout allowed.')


    # Test KHQR refund protection
    try:

        refund_item(
            sale_id=sale.id,
            item_id=sale.items.first().id,
            quantity=1,
            reason='Test refund',
            actor=actor
        )

    except ValidationError as error:

        assert 'payment' in error.detail

        print('Unverified KHQR refund: BLOCKED')

    else:

        raise AssertionError('Unverified KHQR refund allowed.')


    print('ALL KHQR COMPLETION TESTS: PASSED')


with transaction.atomic():

    try:

        run_test()

    finally:

        transaction.set_rollback(True)

print('Test completed. Database changes rolled back.')