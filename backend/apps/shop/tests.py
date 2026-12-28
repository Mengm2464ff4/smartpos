from uuid import uuid4

from django.contrib.auth import get_user_model
from django.test import TestCase

from rest_framework.test import APIClient

from rest_framework_simplejwt.tokens import RefreshToken

from apps.products.models import Category, Product
from apps.sales.models import Sale
from apps.payments.models import Payment

from .models import Order


class ShopTests(TestCase):

    def setUp(self):

        category = Category.objects.create(
            name='Drinks'
        )

        self.product = Product.objects.create(
            category=category,
            name='Water',
            sku='W001',
            cost_price='0.20',
            selling_price='0.50',
            stock_quantity=10
        )

        self.manager = get_user_model().objects.create_user(
            username='manager',
            password='Example!Pass2026',
            role='MANAGER'
        )

        self.staff = APIClient()

        access = RefreshToken.for_user(
            self.manager
        ).access_token

        self.staff.credentials(
            HTTP_AUTHORIZATION=f'Bearer {access}'
        )


    def test_public_products(self):

        response = self.client.get(
            '/api/v1/shop/products/'
        )

        self.assertEqual(
            response.status_code,
            200
        )

        product = response.json()['results'][0]

        self.assertNotIn(
            'cost_price',
            product
        )


    def test_order_completion(self):

        buyer = APIClient()

        registration = buyer.post(

            '/api/v1/shop/auth/register/',

            {
                'name': 'Test Buyer',
                'email': 'buyer@example.com',
                'password': 'Example!Pass2026',
            },

            format='json'
        )

        self.assertEqual(
            registration.status_code,
            201
        )

        buyer.credentials(
            HTTP_AUTHORIZATION=(
                'Shop ' + registration.data['token']
            )
        )

        # Customer cannot access staff APIs
        staff_response = buyer.get(
            '/api/v1/shop/staff/orders/'
        )

        self.assertIn(
            staff_response.status_code,
            [401, 403]
        )

        # Create online order
        payload = {
            'order_key': str(uuid4()),
            'name': 'Test Buyer',
            'phone': '000000000',
            'fulfillment': 'PICKUP',

            'items': [
                {
                    'product': self.product.pk,
                    'quantity': 2
                }
            ],
        }

        response = buyer.post(
            '/api/v1/shop/orders/',
            payload,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            201
        )

        order_id = response.data['id']

        # Retry the same order
        retry = buyer.post(
            '/api/v1/shop/orders/',
            payload,
            format='json'
        )

        self.assertEqual(retry.status_code, 200)

        self.assertEqual(Order.objects.count(), 1)

        # Stock has not been deducted yet
        self.product.refresh_from_db()

        self.assertEqual(
            self.product.stock_quantity,
            10
        )

        # Confirm and complete the order
        url = (
            f'/api/v1/shop/staff/orders/'
            f'{order_id}/status/'
        )

        for state in [
            'CONFIRMED',
            'COMPLETED',
            'COMPLETED',
        ]:

            result = self.staff.post(
                url,
                {'status': state},
                format='json'
            )

            self.assertEqual(
                result.status_code,
                200
            )

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.stock_quantity,
            8
        )

        self.assertEqual(
            Sale.objects.count(),
            1
        )

        self.assertEqual(
            Payment.objects.count(),
            1
        )