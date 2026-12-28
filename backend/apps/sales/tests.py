from decimal import Decimal
from uuid import uuid4
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from apps.products.models import Category, Product
from apps.sales.models import Sale
from apps.inventory.models import StockMovement
from apps.payments.models import Payment

class CheckoutTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.cashier = User.objects.create_user(username='cashier', password='test-pass-123')
        self.manager = User.objects.create_user(username='manager', password='test-pass-123', role='MANAGER')
        category = Category.objects.create(name='Drinks')
        self.product = Product.objects.create(category=category, name='Water', sku='W-01', cost_price=Decimal('0.30'), selling_price=Decimal('1.00'), stock_quantity=5)
        self.client.force_authenticate(self.cashier)
    def payload(self, qty=2):
        return {'checkout_key': str(uuid4()), 'items': [{'product': self.product.pk, 'quantity': qty}], 'method': 'CASH', 'received': '10.00'}
    def test_checkout_and_retry(self):
        body = self.payload()
        first = self.client.post('/api/v1/sales/checkout/', body, format='json')
        self.assertEqual(first.status_code, 201, first.data)
        second = self.client.post('/api/v1/sales/checkout/', body, format='json')
        self.assertEqual(second.status_code, 200, second.data)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 3)
        self.assertEqual(Sale.objects.count(), 1)
        self.assertEqual(Payment.objects.count(), 1)
        self.assertEqual(StockMovement.objects.count(), 1)
        self.assertNotIn('unit_cost', first.data['items'][0])
        body['items'][0]['quantity'] = 1
        self.assertEqual(self.client.post('/api/v1/sales/checkout/', body, format='json').status_code, 400)
    def test_insufficient_stock(self):
        response = self.client.post('/api/v1/sales/checkout/', self.payload(6), format='json')
        self.assertEqual(response.status_code, 400)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)
        self.assertFalse(Sale.objects.exists())
    def test_cashier_cannot_adjust_or_apply_discount(self):
        response = self.client.post('/api/v1/inventory/adjust/', {'product': self.product.pk,'quantity': 1,'kind':'IN'}, format='json')
        self.assertEqual(response.status_code, 403)
        body = self.payload(); body['discount'] = '1.00'
        self.assertEqual(self.client.post('/api/v1/sales/checkout/', body, format='json').status_code, 400)
    def test_refund_restocks_and_caps_quantity(self):
        response = self.client.post('/api/v1/sales/checkout/', self.payload(), format='json')
        self.assertEqual(response.status_code, 201, response.data)
        item = response.data['items'][0]['id']; sale = response.data['id']
        url = f'/api/v1/sales/{sale}/refund/'
        body = {'item': item, 'quantity': 1, 'reason': 'Returned'}
        self.assertEqual(self.client.post(url, body, format='json').status_code, 403)
        self.client.force_authenticate(self.manager)
        self.assertEqual(self.client.post(url, body, format='json').status_code, 201)
        body['quantity'] = 2
        self.assertEqual(self.client.post(url, body, format='json').status_code, 400)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 4)
    def test_cashier_cannot_view_other_sales(self):
        result = self.client.post('/api/v1/sales/checkout/', self.payload(), format='json')
        self.assertEqual(result.status_code, 201)
        other = get_user_model().objects.create_user(username='other')
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get(f"/api/v1/sales/{result.data['id']}/").status_code, 404)