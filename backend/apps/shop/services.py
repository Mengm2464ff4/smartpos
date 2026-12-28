import hashlib
import json
import uuid

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework.exceptions import (
    ValidationError,
    NotFound,
    PermissionDenied
)

from apps.customers.models import Customer
from apps.products.models import Product
from apps.sales.services import checkout
from apps.core.permissions import manager
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from .payway_service import get_payway_credentials
from .payment_initiation import prepare_khqr_payment

from .models import (
    ShopAccount,
    Order,
    OrderItem,
    OnlinePayment,
    StockReservation
)

from .payment_completion import complete_verified_khqr_order
from .coupon_service import resolve_coupon_discount
from .reservation_service import (
    get_available_quantity,
    release_cancelled_order_stock
)

# Create online order
@transaction.atomic
def place_order(account, data):

    account = ShopAccount.objects.select_for_update().get(
        pk=account.pk
    )

    if not account.is_active:

        raise PermissionDenied(
            'Customer account is inactive.'
        )

    data = dict(data)

    # Get selected payment method
    payment_method = data.get(
        'payment_method',
        Order.PaymentMethod.CASH
    )

    if payment_method not in (
        Order.PaymentMethod.CASH,
        Order.PaymentMethod.KHQR,
    ):

        raise ValidationError({
            'payment_method':
                'Invalid payment method.'
        })

    # Normalize coupon code
    coupon_code = (
        data.get('coupon_code') or ''
    ).strip().upper()

    if coupon_code:

        data['coupon_code'] = coupon_code

    else:

        data.pop('coupon_code', None)

    # Generate request fingerprint
    fingerprint = hashlib.sha256(
        json.dumps(
            data,
            default=str,
            sort_keys=True
        ).encode()
    ).hexdigest()

    # Prevent duplicate orders
    previous = Order.objects.filter(
        account=account,
        order_key=data['order_key']
    ).first()

    if previous:

        if previous.request_hash != fingerprint:

            raise ValidationError({
                'order_key':
                    'Already used with different order details.'
            })

        return previous, False

    # KHQR feature protection
    if payment_method == Order.PaymentMethod.KHQR:

        sandbox_enabled = getattr(
            settings,
            'PAYWAY_SANDBOX_ENABLED',
            False
        )

        checkout_enabled = getattr(
            settings,
            'PAYWAY_CHECKOUT_ENABLED',
            False
        )

        if not (
            sandbox_enabled is True
            and checkout_enabled is True
        ):

            raise ValidationError({
                'payment_method':
                    'KHQR checkout is not available yet.'
            })

        # Check server-side credentials
        try:

            get_payway_credentials()

        except ImproperlyConfigured:

            raise ValidationError({
                'payment_method':
                    'KHQR payment is temporarily unavailable.'
            }) from None

    # Validate order items
    items = data['items']

    product_ids = [
        line['product']
        for line in items
    ]

    if (
        not items
        or len(product_ids) != len(set(product_ids))
        or any(
            line['quantity'] <= 0
            for line in items
        )
    ):

        raise ValidationError({
            'items': 'Invalid order items.'
        })

    # Lock available products
    products = {

        product.pk: product

        for product in Product.objects.select_for_update().filter(
            pk__in=product_ids,
            is_active=True
        ).order_by('pk')

    }

    lines = []

    subtotal = Decimal('0.00')

    # Calculate order subtotal
    for line in items:

        product = products.get(
            line['product']
        )

        if (
            not product
            or get_available_quantity(product) < line['quantity']
        ):

            raise ValidationError({
                'items':
                    'One or more products are unavailable.'
            })

        amount = (
            product.selling_price
            * line['quantity']
        )

        subtotal += amount

        lines.append(

            OrderItem(
                product=product,
                product_name=product.name,
                quantity=line['quantity'],
                unit_price=product.selling_price,
                total=amount
            )

        )

    # Apply coupon discount
    coupon = None

    discount = Decimal('0.00')

    if coupon_code:

        coupon, discount = resolve_coupon_discount(
            coupon_code,
            subtotal,
            lock=True
        )

    total = subtotal - discount

    # KHQR requires a positive payment amount
    if (
        payment_method == Order.PaymentMethod.KHQR
        and total <= 0
    ):

        raise ValidationError({
            'total':
                'KHQR payment requires a positive order total.'
        })

    # Create online order
    order = Order.objects.create(

        account=account,

        order_key=data['order_key'],

        request_hash=fingerprint,

        name=data['name'],

        phone=data['phone'],

        address=data['address'],

        fulfillment=data['fulfillment'],

        payment_method=payment_method,

        coupon=coupon,

        coupon_code=coupon_code,

        discount=discount,

        total=total

    )

    # Save order items
    for line in lines:

        line.order = order

    OrderItem.objects.bulk_create(lines)

    # Prepare KHQR payment and reserve stock
    if payment_method == Order.PaymentMethod.KHQR:

        prepare_khqr_payment(
            account,
            order.id
        )

    return order, True

# Internal cancellation helper
# Called inside an atomic transaction with a locked order
def _cancel_locked_order(order):

    if order.sale_id:

        raise ValidationError({
            'status': 'An order with a sale cannot be cancelled.'
        })

    order.status = Order.Status.CANCELLED

    order.save(
        update_fields=[
            'status',
            'updated_at'
        ]
    )

    # Release reservations for unpaid KHQR orders
    if order.payment_method == Order.PaymentMethod.KHQR:

        release_cancelled_order_stock(
            order.id
        )

    return order


# Update online order status
@transaction.atomic
def update_status(order_id, target, actor):

    order = Order.objects.select_for_update().get(
        pk=order_id
    )

    # Require manager permission for KHQR orders
    if order.payment_method == Order.PaymentMethod.KHQR:

        if not getattr(actor, 'pk', None):

            raise PermissionDenied(
                'Manager access required.'
            )

        actor = get_user_model().objects.select_for_update().filter(
            pk=actor.pk,
            is_active=True
        ).first()

        if actor is None or not manager(actor):

            raise PermissionDenied(
                'Manager access required.'
            )


    # Prevent duplicate processing
    if order.status == target:

        return order


    # Allowed status transitions
    allowed = {

        Order.Status.PENDING: [
            Order.Status.CONFIRMED,
            Order.Status.CANCELLED,
        ],

        Order.Status.CONFIRMED: [
            Order.Status.OUT_FOR_DELIVERY,
            Order.Status.COMPLETED,
            Order.Status.CANCELLED,
        ],

        Order.Status.OUT_FOR_DELIVERY: [
            Order.Status.COMPLETED,
            Order.Status.CANCELLED,
        ],

    }

    if target not in allowed.get(order.status, []):

        raise ValidationError({
            'status': 'Invalid status transition.'
        })


    # Handle staff cancellation
    if target == Order.Status.CANCELLED:

        return _cancel_locked_order(order)


    # Pickup orders cannot be dispatched
    if (
        target == Order.Status.OUT_FOR_DELIVERY
        and order.fulfillment != Order.Fulfillment.DELIVERY
    ):

        raise ValidationError({
            'status':
                'Pickup orders cannot be dispatched.'
        })


    # Process verified KHQR orders
    if order.payment_method == Order.PaymentMethod.KHQR:

        # Complete the paid KHQR order
        if target == Order.Status.COMPLETED:

            completed, _ = complete_verified_khqr_order(
                order.id,
                actor
            )

            return completed


        # Verify payment before confirming or dispatching
        validate_verified_khqr_order(order)

        order.status = target

        order.save(
            update_fields=[
                'status',
                'updated_at'
            ]
        )

        return order


    # Reject unsupported payment methods
    if order.payment_method != Order.PaymentMethod.CASH:

        raise ValidationError({
            'payment_method':
                'Unsupported payment method.'
        })


    # Complete cash order
    if target == Order.Status.COMPLETED:

        actor = get_user_model().objects.select_for_update().get(
            pk=actor.pk
        )

        account = ShopAccount.objects.select_for_update().get(
            pk=order.account_id
        )

        lines = list(
            order.items.all()
        )

        product_ids = [
            line.product_id
            for line in lines
        ]

        products = {

            product.pk: product

            for product in Product.objects.select_for_update().filter(

                pk__in=product_ids,

                is_active=True

            ).order_by('pk')

        }


        # Recheck available stock and prices
        for line in lines:

            product = products.get(
                line.product_id
            )

            if (
                not product
                or get_available_quantity(product) < line.quantity
            ):

                raise ValidationError({
                    'items':
                        'Insufficient available stock.'
                })

            if product.selling_price != line.unit_price:

                raise ValidationError({
                    'items':
                        'Price changed. Cancel and place a new order.'
                })


        # Connect online account to POS customer
        if not account.customer_id:

            account.customer = Customer.objects.create(

                name=order.name,

                email=account.email,

                phone=order.phone,

                address=order.address

            )

            account.save(
                update_fields=['customer']
            )


        # Reuse existing SmartPOS cash checkout
        sale, _ = checkout(

            actor=actor,

            data={

                'checkout_key': uuid.uuid4(),

                'customer': account.customer_id,

                'items': [

                    {

                        'product': line.product_id,

                        'quantity': line.quantity

                    }

                    for line in lines

                ],

                'discount': order.discount,

                'method': 'CASH',

                'received': order.total,

            }

        )


        # Verify the sale total
        if sale.total != order.total:

            raise ValidationError({
                'total':
                    'Sale total does not match order total.'
            })


        order.sale = sale


    # Save updated cash order status
    order.status = target

    order.save(
        update_fields=[
            'status',
            'sale',
            'updated_at'
        ]
    )

    return order

# Validate KHQR payment before processing an order
def validate_verified_khqr_order(order):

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
                'A verified KHQR payment is required.'
        })

    item_ids = set(
        order.items.values_list('id', flat=True)
    )

    reserved_item_ids = set(
        StockReservation.objects.select_for_update().filter(
            order_item_id__in=item_ids,
            status=StockReservation.Status.ACTIVE
        ).order_by('pk').values_list(
            'order_item_id',
            flat=True
        )
    )

    if not item_ids or reserved_item_ids != item_ids:

        raise ValidationError({
            'stock':
                'Active stock reservations are missing.'
        })

    return payment

# Cancel customer order
@transaction.atomic
def cancel_order(account, order_id):

    order = Order.objects.select_for_update().filter(

        pk=order_id,

        account=account

    ).first()

    if not order:

        raise NotFound()

    if order.status == Order.Status.CANCELLED:

        return order

    if order.status != Order.Status.PENDING:

        raise ValidationError({
            'status':
                'Only pending orders can be cancelled.'
        })

    return _cancel_locked_order(order)


# Check whether customer purchased the product
def has_completed_purchase(account, product_id):

    return Order.objects.filter(

        account=account,

        status=Order.Status.COMPLETED,

        items__product_id=product_id

    ).exists()