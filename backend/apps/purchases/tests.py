from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from apps.products.models import Category, Product
from apps.suppliers.models import Supplier
from apps.inventory.models import StockMovement
from .models import Purchase
class PurchaseTests(APITestCase):
    def test_receive_purchase(self):
        user = get_user_model().objects.create_user(username='manager', role='MANAGER')
        self.client.force_authenticate(user)
        p = Product.objects.create(name='Water', sku='W', category=Category.objects.create(name='Drinks'), cost_price='0.30', selling_price='1.00')
        supplier = Supplier.objects.create(name='Supplier')
        body = {'supplier': supplier.pk, 'items': [{'product': p.pk, 'quantity': 5, 'unit_cost': '0.40'}]}
        result = self.client.post('/api/v1/purchases/', body, format='json')
        self.assertEqual(result.status_code, 201, result.data)
        p.refresh_from_db()
        self.assertEqual(p.stock_quantity, 5)
        self.assertEqual(Purchase.objects.count(), 1)
        self.assertEqual(StockMovement.objects.count(), 1)