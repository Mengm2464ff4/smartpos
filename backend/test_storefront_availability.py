import uuid

from django.db import transaction

from rest_framework.test import APIClient

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem
)

from apps.shop.services import cancel_order

from apps.shop.payment_initiation import (
    prepare_khqr_payment
)

from apps.shop.reservation_service import (
    get_available_quantity,
    annotate_shop_availability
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
                selling_price__gt=0
            )
            if 1 <= get_available_quantity(product) <= 100
        ),
        None
    )

    assert account is not None, 'No active customer.'
    assert product is not None, 'No available product.'

    original_stock = product.stock_quantity

    available = get_available_quantity(product)

    print('Product:', product.name)
    print('Physical stock:', original_stock)
    print('Available before reservation:', available)

    total = product.selling_price * available

    # Create temporary KHQR order
    order = Order.objects.create(
        account=account,
        order_key=uuid.uuid4(),
        request_hash=uuid.uuid4().hex * 2,
        name=account.name,
        phone='010000000',
        address='Test address',
        fulfillment=Order.Fulfillment.DELIVERY,
        payment_method=Order.PaymentMethod.KHQR,
        total=total
    )

    OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=available,
        unit_price=product.selling_price,
        total=total
    )

    # Reserve all remaining available stock
    prepare_khqr_payment(
        account,
        order.id
    )

    annotated = annotate_shop_availability(
        Product.objects.all()
    ).get(
        pk=product.id
    )

    assert annotated.shop_available_quantity == 0

    assert annotated.stock_quantity == original_stock

    print('Available after reservation:', 0)

    print('Full stock reservation: PASSED')

    # Test actual public product API
    client = APIClient(HTTP_HOST='localhost')

    response = client.get(
        f'/api/v1/shop/products/{product.id}/'
    )

    assert response.status_code == 200

    assert response.json()['available'] is False

    print('Storefront out-of-stock protection: PASSED')

    # Test catalog API
    response = client.get(
        '/api/v1/shop/catalog/'
    )

    assert response.status_code == 200

    print('Catalog API compatibility: PASSED')

    # Safely cancel unused payment
    cancel_order(
        account,
        order.id
    )

    product.refresh_from_db()

    assert product.stock_quantity == original_stock

    assert get_available_quantity(product) == available

    print('Stock restoration: PASSED')

    # Verify product is available again
    response = client.get(
        f'/api/v1/shop/products/{product.id}/'
    )

    assert response.status_code == 200

    assert response.json()['available'] is True

    print('Storefront availability restoration: PASSED')

    print('ALL STOREFRONT AVAILABILITY TESTS: PASSED')


with transaction.atomic():

    try:

        run_tests()

    finally:

        transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')