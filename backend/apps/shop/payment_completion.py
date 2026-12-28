import hashlib
import uuid

from decimal import Decimal, ROUND_DOWN

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError
)

from apps.core.permissions import manager
from apps.customers.models import Customer
from apps.inventory.services import apply_movement
from apps.payments.models import Payment
from apps.products.models import Product
from apps.sales.models import Sale, SaleItem

from .models import (
    OnlinePayment,
    Order,
    ShopAccount,
    StockReservation
)


CENT = Decimal('0.01')


# Complete verified KHQR order
@transaction.atomic
def complete_verified_khqr_order(order_id, actor):

    # Lock the online order
    order = Order.objects.select_for_update().get(
        pk=order_id
    )

    # Verify manager permissions
    actor = get_user_model().objects.select_for_update().get(
        pk=actor.pk
    )

    if not actor.is_active or not manager(actor):

        raise PermissionDenied(
            'Manager access required.'
        )

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise ValidationError({
            'payment': 'This is not a KHQR order.'
        })


    # Find the verified online payment
    payment = OnlinePayment.objects.select_for_update().filter(
        order_id=order.id
    ).first()

    if (
        payment is None
        or payment.status != OnlinePayment.Status.PAID
        or payment.provider != 'PAYWAY'
        or payment.environment != 'SANDBOX'
        or payment.currency != 'USD'
        or payment.amount <= 0
        or payment.amount != order.total
        or not payment.verified_at
        or not payment.provider_reference
    ):

        raise ValidationError({
            'payment':
                'A verified sandbox KHQR payment is required.'
        })


    # Prevent duplicate order completion
    if order.status == Order.Status.COMPLETED:

        if not order.sale_id or not Payment.objects.filter(
            sale_id=order.sale_id,
            sale__total=order.total,
            method=Payment.Method.KHQR,
            amount=order.total,
            received=order.total,
            change=Decimal('0.00')
        ).exists():

            raise ValidationError({
                'payment':
                    'Completed order requires reconciliation.'
            })

        return order, False


    # Validate current order status
    if order.sale_id or order.status not in (
        Order.Status.CONFIRMED,
        Order.Status.OUT_FOR_DELIVERY
    ):

        raise ValidationError({
            'status':
                'Only confirmed or dispatched orders can be completed.'
        })


    # Lock customer account
    account = ShopAccount.objects.select_for_update().get(
        pk=order.account_id
    )


    # Get order items
    lines = list(
        order.items.select_for_update().order_by('pk')
    )

    product_ids = [
        line.product_id
        for line in lines
    ]

    if not lines or len(set(product_ids)) != len(product_ids):

        raise ValidationError({
            'items': 'Invalid or duplicate order items.'
        })


    # Validate original order prices
    for line in lines:

        if (
            line.quantity <= 0
            or line.unit_price < 0
            or line.total != line.unit_price * line.quantity
        ):

            raise ValidationError({
                'items': 'Invalid order item totals.'
            })


    # Calculate subtotal
    subtotal = sum(
        (line.total for line in lines),
        Decimal('0.00')
    )

    if (
        subtotal <= 0
        or order.discount < 0
        or subtotal - order.discount != order.total
    ):

        raise ValidationError({
            'total': 'Order totals do not match.'
        })


    # Connect online account to POS customer
    if account.customer_id:

        if not Customer.objects.select_for_update().filter(
            pk=account.customer_id,
            is_active=True
        ).exists():

            raise ValidationError({
                'customer': 'Active customer not found.'
            })

    else:

        account.customer = Customer.objects.create(

            name=order.name,

            email=account.email,

            phone=order.phone,

            address=order.address

        )

        account.save(
            update_fields=['customer']
        )


    # Lock products
    products = {

        product.pk: product

        for product in Product.objects.select_for_update().filter(

            pk__in=product_ids,

            is_active=True

        ).order_by('pk')

    }


    # Validate physical stock
    for line in lines:

        product = products.get(
            line.product_id
        )

        if (
            product is None
            or product.stock_quantity < line.quantity
        ):

            raise ValidationError({
                'stock':
                    'Insufficient stock. Manual review required.'
            })


    # Find reserved stock
    item_ids = {
        line.id
        for line in lines
    }

    reservations = list(

        StockReservation.objects.select_for_update().filter(

            order_item_id__in=item_ids

        ).order_by('pk')

    )

    active_ids = {

        reservation.order_item_id

        for reservation in reservations

        if reservation.status == StockReservation.Status.ACTIVE

    }

    if active_ids != item_ids:

        raise ValidationError({
            'stock': 'Active stock reservations are missing.'
        })


    # Consume reservations before deducting physical stock
    StockReservation.objects.filter(

        pk__in=[
            reservation.pk
            for reservation in reservations
        ]

    ).update(

        status=StockReservation.Status.CONSUMED,

        updated_at=timezone.now()

    )


    # Generate a stable checkout key
    checkout_key = uuid.uuid5(

        uuid.NAMESPACE_URL,

        f'smartpos:khqr:{order.id}:{payment.transaction_id}'

    )


    # Generate request fingerprint
    fingerprint = hashlib.sha256(

        f'{order.request_hash}:{payment.transaction_id}'.encode()

    ).hexdigest()


    # Create POS sale
    sale = Sale.objects.create(

        cashier=actor,

        customer_id=account.customer_id,

        checkout_key=checkout_key,

        request_hash=fingerprint,

        subtotal=subtotal,

        discount=order.discount,

        total=order.total

    )


    # Allocate coupon discount across sale items
    running_gross = Decimal('0.00')

    allocated = Decimal('0.00')


    # Create sale items
    for index, line in enumerate(lines):

        product = products[line.product_id]

        running_gross += line.total


        if index == len(lines) - 1:

            cumulative = order.discount

        else:

            cumulative = (

                order.discount * running_gross / subtotal

            ).quantize(
                CENT,
                rounding=ROUND_DOWN
            )


        line_discount = cumulative - allocated

        allocated = cumulative


        # Save sale item
        SaleItem.objects.create(

            sale=sale,

            product=product,

            product_name=line.product_name,

            quantity=line.quantity,

            unit_price=line.unit_price,

            unit_cost=product.cost_price,

            net_total=line.total - line_discount

        )


        # Deduct physical stock
        apply_movement(

            product,

            -line.quantity,

            'SALE',

            actor,

            reference=f'sale:{sale.pk}'

        )


    # Verify allocated discount
    if allocated != order.discount:

        raise ValidationError({
            'discount': 'Discount allocation mismatch.'
        })


    # Record KHQR payment in POS
    Payment.objects.create(

        sale=sale,

        method=Payment.Method.KHQR,

        amount=order.total,

        received=order.total,

        change=Decimal('0.00')

    )


    # Connect sale to online order
    order.sale = sale

    order.status = Order.Status.COMPLETED


    # Save completed order
    order.save(

        update_fields=[
            'sale',
            'status',
            'updated_at'
        ]

    )


    return order, True