import uuid

from unittest.mock import patch

from django.db import transaction
from django.test import override_settings

from rest_framework.test import APIClient

from apps.products.models import Product

from apps.shop.models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment
)

from apps.shop.reservation_service import get_available_quantity

from apps.shop.payment_initiation import (
    _claim_qr_request,
    _save_checkout_url
)

from apps.shop.payment_verification import (
    PaymentVerificationError
)


def run_test():

    account = ShopAccount.objects.filter(
        is_active=True
    ).first()

    assert account is not None, 'No active customer.'

    other_account = ShopAccount.objects.filter(
        is_active=True
    ).exclude(
        pk=account.pk
    ).first()

    assert other_account is not None, 'Two active customers are required.'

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

    assert product is not None, 'No available product.'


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

    OrderItem.objects.create(
        order=order,
        product=product,
        product_name=product.name,
        quantity=1,
        unit_price=product.selling_price,
        total=product.selling_price
    )


    # Payment API URLs
    base_url = f'/api/v1/shop/orders/{order.id}/payment/'

    initiate_url = f'{base_url}initiate/'

    verify_url = f'{base_url}verify/'


    client = APIClient(
        HTTP_HOST='localhost'
    )


    # Reject unauthenticated requests
    response = client.get(base_url)

    assert response.status_code in (401, 403)

    print('Unauthenticated payment access: BLOCKED')


    # Reject another customer's access
    client.force_authenticate(
        user=other_account
    )

    response = client.get(base_url)

    assert response.status_code == 404

    response = client.post(
        initiate_url,
        {},
        format='json'
    )

    assert response.status_code == 404

    response = client.post(
        verify_url,
        {},
        format='json'
    )

    assert response.status_code == 404

    print('Cross-customer payment access: BLOCKED')


    # Authenticate correct customer
    client.force_authenticate(
        user=account
    )


    # Test disabled integration
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=False,
        PAYWAY_CHECKOUT_ENABLED=False
    ):

        response = client.get(base_url)

        assert response.status_code == 200
        assert response.json()['status'] == 'NOT_STARTED'
        assert response.json()['checkout_enabled'] is False

        response = client.post(
            initiate_url,
            {},
            format='json'
        )

        assert response.status_code == 503

        assert not OnlinePayment.objects.filter(
            order=order
        ).exists()

        print('Disabled payment API: BLOCKED')


    # Local QR generation simulation
    def mock_initiate(customer, order_id):

        payment, claimed = _claim_qr_request(
            customer,
            order_id
        )

        if claimed:

            payment = _save_checkout_url(
                customer,
                payment,
                'https://qrapi.payway.com.kh/test-only'
            )

        return payment, claimed


    # Enable only inside test settings
    with override_settings(
        PAYWAY_SANDBOX_ENABLED=True,
        PAYWAY_CHECKOUT_ENABLED=True
    ):

        with patch(
            'apps.shop.payment_views.initiate_khqr_payment',
            side_effect=mock_initiate
        ):

            response = client.post(
                initiate_url,
                {
                    'amount': '0.01',
                    'status': 'PAID'
                },
                format='json'
            )

        assert response.status_code == 200, response.data

        data = response.json()

        assert data['status'] == 'PENDING'

        assert data['amount'] == str(order.total)

        assert data['checkout_url'] is not None

        print('Customer KHQR initiation API: PASSED')
        print('Client payment amount manipulation: BLOCKED')


        # Retrieve payment status
        response = client.get(base_url)

        assert response.status_code == 200
        assert response.json()['status'] == 'PENDING'

        print('Customer payment status API: PASSED')


        payment = OnlinePayment.objects.get(
            order=order
        )


        # Simulate unconfirmed payment
        with patch(
            'apps.shop.payment_service.verify_sandbox_payment',
            side_effect=PaymentVerificationError(
                'Payment not confirmed.'
            )
        ):

            response = client.post(
                verify_url,
                {},
                format='json'
            )

        assert response.status_code == 409

        payment.refresh_from_db()

        assert payment.status == OnlinePayment.Status.PENDING

        print('Unconfirmed payment verification: BLOCKED')


        # Simulate approved payment
        with patch(
            'apps.shop.payment_service.verify_sandbox_payment',
            return_value={
                'transaction_id': payment.transaction_id,
                'amount': payment.amount,
                'currency': 'USD',
                'provider_reference': 'TEST123456'
            }
        ):

            response = client.post(
                verify_url,
                {},
                format='json'
            )

        assert response.status_code == 200, response.data

        data = response.json()

        assert data['status'] == 'PAID'

        assert data['checkout_url'] is None

        assert data['verified_at'] is not None

        print('Customer payment verification API: PASSED')
        print('Paid QR URL protection: PASSED')


        # Verify duplicate request protection
        with patch(
            'apps.shop.payment_service.verify_sandbox_payment'
        ) as mocked:

            response = client.post(
                verify_url,
                {},
                format='json'
            )

            assert response.status_code == 200
            assert response.json()['status'] == 'PAID'

            mocked.assert_not_called()

        print('Duplicate verification request: PASSED')


    print('ALL PAYMENT API TESTS: PASSED')


# Run with isolated throttle cache and rollback protection
with override_settings(
    CACHES={
        'default': {
            'BACKEND': (
                'django.core.cache.backends.locmem.LocMemCache'
            ),
            'LOCATION': uuid.uuid4().hex
        }
    }
):

    with transaction.atomic():

        try:

            with patch(
                'apps.shop.payway_client.requests.post',
                side_effect=AssertionError(
                    'Unexpected real PayWay request.'
                )
            ):

                run_test()

        finally:

            transaction.set_rollback(True)


print('Test completed. Database changes rolled back.')