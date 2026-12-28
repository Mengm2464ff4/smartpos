import uuid

from unittest.mock import patch
from django.db import transaction

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation,
)

from apps.shop.reservation_service import (
    reserve_order_stock,
    get_available_quantity,
)

from apps.shop.payment_service import record_verified_payment
from apps.shop.reservation_service import (
    reserve_order_stock,
    get_available_quantity,
)
from apps.shop.payment_service import record_verified_payment


with transaction.atomic():
    account = ShopAccount.objects.filter(is_active=True).first()

    product = next(
        (
            item for item in Product.objects.filter(
                is_active=True,
                stock_quantity__gte=1,
                selling_price__gt=0,
            )
            if get_available_quantity(item) >= 1
        ),
        None,
    )

    assert account is not None, 'No active customer found.'
    assert product is not None, 'No available product found.'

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
        total=product.selling_price,
    )

    item = OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=1,
        unit_price=product.selling_price,
        total=product.selling_price,
    )

    reserve_order_stock(order.id)
    payment = OnlinePayment.objects.create(order=order, transaction_id=uuid.uuid4().hex[:20], amount=order.total, currency="USD", provider="PAYWAY", environment="SANDBOX", status=OnlinePayment.Status.PENDING)
    verified = {"transaction_id": payment.transaction_id, "amount": payment.amount, "currency": "USD", "provider_reference": "TEST123456"}
    with patch("apps.shop.payment_service.verify_sandbox_payment", return_value=verified):
        recorded, created = record_verified_payment(payment.id)
        assert created is True
        assert recorded.status == OnlinePayment.Status.PAID
        assert recorded.verified_at is not None
    print("Payment recording: PASSED")
    with patch("apps.shop.payment_service.verify_sandbox_payment") as mocked:
        repeated, created_again = record_verified_payment(payment.id)
        assert created_again is False
        assert repeated.id == recorded.id
        mocked.assert_not_called()
    print("Duplicate payment protection: PASSED")
    product.refresh_from_db()
    assert product.stock_quantity == original_stock
    print("Physical stock protection: PASSED")
    assert StockReservation.objects.get(order_item=item).status == StockReservation.Status.ACTIVE
    print("Stock reservation protection: PASSED")
    order.refresh_from_db()
    assert order.status == Order.Status.PENDING and order.sale_id is None
    print("Order completion protection: PASSED")
    transaction.set_rollback(True)

print("Test completed. Database changes rolled back.")
