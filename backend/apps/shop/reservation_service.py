from django.db import transaction

from django.utils import timezone

from rest_framework.exceptions import ValidationError

from apps.products.models import Product

from .models import (
    Order,
    StockReservation,
    OnlinePayment,
)

from django.db.models import (
    Sum,
    F,
    OuterRef,
    Subquery,
    Value,
    BigIntegerField,
    IntegerField,
    Case,
    When
)

from django.db.models.functions import (
    Coalesce,
    Greatest
)

# Calculate reserved quantity
def get_reserved_quantity(product_id):

    result = StockReservation.objects.filter(
        order_item__product_id=product_id,
        status=StockReservation.Status.ACTIVE
    ).aggregate(
        quantity=Sum('order_item__quantity')
    )

    return result['quantity'] or 0


# Calculate available stock
def get_available_quantity(product):

    reserved = get_reserved_quantity(product.pk)

    return max(
        0,
        product.stock_quantity - reserved
    )


# Reserve products for an online payment
@transaction.atomic
def reserve_order_stock(order_id):

    order = Order.objects.select_for_update().get(
        pk=order_id
    )

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise ValidationError({
            'payment_method':
                'Stock reservation requires KHQR payment.'
        })

    if order.status != Order.Status.PENDING:

        raise ValidationError({
            'status':
                'Only pending orders can reserve stock.'
        })

    items = list(
        order.items.all().order_by('product_id')
    )

    if not items:

        raise ValidationError({
            'items': 'The order has no products.'
        })

    # Prevent duplicate reservations
    existing = list(
        StockReservation.objects.filter(
            order_item__order=order
        )
    )

    if existing:

        if (
            len(existing) == len(items)
            and all(
                reservation.status == StockReservation.Status.ACTIVE
                for reservation in existing
            )
        ):

            return order

        raise ValidationError({
            'stock':
                'This order already has reservation history.'
        })

    # Calculate required product quantities
    requirements = {}

    for item in items:

        requirements[item.product_id] = (
            requirements.get(item.product_id, 0)
            + item.quantity
        )

    # Lock products during reservation
    products = {

        product.pk: product

        for product in Product.objects.select_for_update().filter(
            pk__in=requirements.keys(),
            is_active=True
        ).order_by('pk')

    }

    # Validate available stock
    for product_id, quantity in requirements.items():

        product = products.get(product_id)

        if not product:

            raise ValidationError({
                'stock':
                    'One or more products are unavailable.'
            })

        available = get_available_quantity(product)

        if available < quantity:

            raise ValidationError({
                'stock':
                    f'Insufficient available stock for {product.name}.'
            })

    # Create reservation records
    StockReservation.objects.bulk_create([

        StockReservation(
            order_item=item,
            status=StockReservation.Status.ACTIVE
        )

        for item in items

    ])

    return order


# Release stock after safe order cancellation
@transaction.atomic
def release_cancelled_order_stock(order_id):

    order = Order.objects.select_for_update().get(
        pk=order_id
    )

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise ValidationError({
            'payment_method':
                'This is not a KHQR order.'
        })

    if order.status != Order.Status.CANCELLED:

        raise ValidationError({
            'status':
                'The order must be cancelled first.'
        })

    if order.sale_id:

        raise ValidationError({
            'payment':
                'An order with a sale cannot release stock.'
        })

    # Lock the online payment record
    payment = OnlinePayment.objects.select_for_update().filter(
        order_id=order.id
    ).first()

    if payment:

        # Validate payment information
        if (
            payment.provider != 'PAYWAY'
            or payment.environment != 'SANDBOX'
            or payment.currency != 'USD'
            or payment.amount <= 0
            or payment.amount != order.total
        ):

            raise ValidationError({
                'payment':
                    'Invalid online payment information.'
            })

        # Safe cancellation statuses
        safe_statuses = (
            OnlinePayment.Status.CREATED,
            OnlinePayment.Status.CANCELLED,
        )

        # Prevent cancellation after a QR request
        if (
            payment.status not in safe_statuses
            or payment.request_started_at is not None
            or payment.checkout_url
            or payment.expires_at is not None
            or payment.verified_at is not None
            or payment.provider_reference
        ):

            raise ValidationError({
                'payment':
                    'Payment must be verified before cancellation.'
            })

    # Find products belonging to this order
    product_ids = order.items.values_list(
        'product_id',
        flat=True
    )

    # Lock products before releasing reservations
    list(
        Product.objects.select_for_update().filter(
            pk__in=product_ids
        ).order_by('pk')
    )

    # Find stock reservations
    reservations = StockReservation.objects.filter(
        order_item__order=order
    )

    # Consumed stock cannot be released
    if reservations.filter(
        status=StockReservation.Status.CONSUMED
    ).exists():

        raise ValidationError({
            'stock':
                'Consumed stock cannot be released.'
        })

    # Release active reservations
    released_count = reservations.filter(
        status=StockReservation.Status.ACTIVE
    ).update(
        status=StockReservation.Status.RELEASED,
        updated_at=timezone.now()
    )

    # Cancel the unused online payment
    if (
        payment
        and payment.status != OnlinePayment.Status.CANCELLED
    ):

        payment.status = OnlinePayment.Status.CANCELLED

        payment.save(
            update_fields=[
                'status',
                'updated_at',
            ]
        )

    return released_count

# Annotate products with available stock for storefront queries
def annotate_shop_availability(queryset):

    reserved_stock = StockReservation.objects.filter(

        order_item__product_id=OuterRef('pk'),

        status=StockReservation.Status.ACTIVE

    ).order_by().values(

        'order_item__product_id'

    ).annotate(

        quantity=Sum('order_item__quantity')

    ).values('quantity')[:1]


    return queryset.annotate(

        shop_reserved_quantity=Coalesce(

            Subquery(
                reserved_stock,
                output_field=BigIntegerField()
            ),

            Value(
                0,
                output_field=BigIntegerField()
            )

        )

    ).annotate(

        shop_available_quantity=Greatest(

            F('stock_quantity') -
            F('shop_reserved_quantity'),

            Value(0),

            output_field=BigIntegerField()

        )

    ).annotate(

        shop_has_available_stock=Case(

            When(
                shop_available_quantity__gt=0,
                then=Value(1)
            ),

            default=Value(0),

            output_field=IntegerField()

        )

    )