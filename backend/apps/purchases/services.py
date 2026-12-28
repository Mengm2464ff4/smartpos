from django.db import transaction
from rest_framework.exceptions import ValidationError
from apps.products.models import Product
from apps.suppliers.models import Supplier
from apps.inventory.services import apply_movement
from .models import Purchase, PurchaseItem

@transaction.atomic
def receive_purchase(*, supplier_id, items, actor):
    if not Supplier.objects.filter(pk=supplier_id, is_active=True).exists():
        raise ValidationError({'supplier': 'Active supplier not found'})
    ids = [line['product'] for line in items]
    products = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=ids, is_active=True).order_by('pk')}
    if len(products) != len(ids):
        raise ValidationError({'items': 'Missing, duplicate or inactive product'})
    total = sum(line['quantity'] * line['unit_cost'] for line in items)
    purchase = Purchase.objects.create(supplier_id=supplier_id, created_by=actor, total=total)
    for line in items:
        product = products[line['product']]
        PurchaseItem.objects.create(purchase=purchase, product=product, quantity=line['quantity'], unit_cost=line['unit_cost'])
        # Starter policy: last purchase cost becomes the current product cost.
        product.cost_price = line['unit_cost']
        product.save(update_fields=['cost_price'])
        apply_movement(product, line['quantity'], 'PURCHASE', actor, reference=f'purchase:{purchase.pk}')
    return purchase