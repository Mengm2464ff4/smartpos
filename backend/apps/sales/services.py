import hashlib
import json
from decimal import Decimal, ROUND_DOWN
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Sum
from rest_framework.exceptions import ValidationError
from apps.products.models import Product
from apps.core.permissions import manager
from apps.customers.models import Customer
from apps.payments.models import Payment
from apps.inventory.services import apply_movement
from .models import Sale, SaleItem, Refund

CENT = Decimal('0.01')

@transaction.atomic
def checkout(*, actor, data):
    if data.get('method') not in (
        Payment.Method.CASH,
        Payment.Method.DEMO_QR,
        Payment.Method.DEMO_CARD
    ):

        raise ValidationError({
            'method':
                'Only cash and simulated payments are allowed at the POS.'
        })
    # Lock the cashier row to serialize retries using the same checkout key.
    actor = get_user_model().objects.select_for_update().get(pk=actor.pk)
    fingerprint = hashlib.sha256(json.dumps(data, default=str, sort_keys=True).encode()).hexdigest()
    previous = Sale.objects.filter(cashier=actor, checkout_key=data['checkout_key']).first()
    
    if previous:
        if previous.request_hash != fingerprint:
            raise ValidationError({'checkout_key': 'Key already used with different checkout data'})
        return previous, False
    customer_id = data.get('customer')
    if customer_id and not Customer.objects.filter(pk=customer_id, is_active=True).exists():
        raise ValidationError({'customer': 'Active customer not found'})
    lines = data['items']
    ids = [line['product'] for line in lines]
    products = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=ids, is_active=True).order_by('pk')}
    if len(products) != len(ids):
        raise ValidationError({'items': 'Missing, duplicate or inactive product'})
    for line in lines:
        p = products[line['product']]
        if p.stock_quantity < line['quantity']:
            raise ValidationError({'stock': f'Insufficient stock for {p.sku}'})
    subtotal = sum((products[line['product']].selling_price * line['quantity'] for line in lines), Decimal('0.00'))
    discount = data['discount']
    if discount and not manager(actor):
        raise ValidationError({'discount': 'Only managers can apply discounts in this starter'})
    if discount > subtotal:
        raise ValidationError({'discount': 'Discount exceeds subtotal'})
    total = subtotal - discount
    received = data['received']
    if received < total or (data['method'] != Payment.Method.CASH and received != total):
        raise ValidationError({'received': 'Invalid payment amount'})
    sale = Sale.objects.create(cashier=actor, customer_id=customer_id, checkout_key=data['checkout_key'],
        request_hash=fingerprint, subtotal=subtotal, discount=discount, total=total)
    # Allocate discounts proportionally via cumulative rounding. Last line absorbs rounding remainder.
    allocated = Decimal('0.00')
    running_gross = Decimal('0.00')
    for line in lines:
        p = products[line['product']]
        gross = p.selling_price * line['quantity']
        running_gross += gross
        cumulative = (discount * running_gross / subtotal).quantize(CENT, rounding=ROUND_DOWN) if subtotal else Decimal('0.00')
        line_discount = cumulative - allocated
        allocated = cumulative
        SaleItem.objects.create(sale=sale, product=p, product_name=p.name, quantity=line['quantity'],
            unit_price=p.selling_price, unit_cost=p.cost_price, net_total=gross-line_discount)
        apply_movement(p, -line['quantity'], 'SALE', actor, reference=f'sale:{sale.pk}')
    Payment.objects.create(sale=sale, method=data['method'], amount=total, received=received, change=received-total)
    return sale, True

@transaction.atomic
def refund_item(*, sale_id, item_id, quantity, reason, actor):
    if Payment.objects.filter(
        sale_id=sale_id,
        method='KHQR'
    ).exists():

        raise ValidationError({
            'payment':
                'KHQR refunds require PayWay refund integration.'
        })
    item = SaleItem.objects.select_for_update().filter(pk=item_id, sale_id=sale_id).first()
    if not item:
        raise ValidationError({'item': 'Sale item not found'})
    totals = item.refunds.aggregate(q=Sum('quantity'), a=Sum('amount'))
    prior_qty = totals['q'] or 0
    prior_amount = totals['a'] or Decimal('0.00')
    if quantity <= 0 or prior_qty + quantity > item.quantity:
        raise ValidationError({'quantity': 'Refund exceeds remaining sold quantity'})
    cumulative = (item.net_total * (prior_qty + quantity) / item.quantity).quantize(CENT, rounding=ROUND_DOWN)
    amount = cumulative - prior_amount
    product = Product.objects.select_for_update().get(pk=item.product_id)
    refund = Refund.objects.create(item=item, quantity=quantity, amount=amount, reason=reason, approved_by=actor)
    apply_movement(product, quantity, 'REFUND', actor, reference=f'refund:{refund.pk}')
    return refund