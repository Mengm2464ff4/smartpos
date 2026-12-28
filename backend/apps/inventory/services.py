from django.db import transaction

from rest_framework.exceptions import ValidationError

from apps.products.models import Product

from .models import StockMovement


# Apply inventory movement
def apply_movement(
    product,
    delta,
    kind,
    actor,
    reference='',
    note=''
):

    from apps.shop.reservation_service import get_reserved_quantity


    if delta == 0 or product.stock_quantity + delta < 0:

        raise ValidationError({
            'stock':
                f'Invalid quantity or insufficient stock for {product.sku}'
        })


    # Prevent selling or removing reserved stock
    if delta < 0:

        reserved = get_reserved_quantity(product.pk)

        remaining = product.stock_quantity + delta


        if remaining < reserved:

            raise ValidationError({
                'stock':
                    f'Some stock is reserved for online orders: {product.sku}'
            })


    product.stock_quantity += delta


    product.save(
        update_fields=['stock_quantity']
    )


    return StockMovement.objects.create(

        product=product,

        kind=kind,

        quantity=abs(delta),

        balance_after=product.stock_quantity,

        actor=actor,

        reference=reference,

        note=note

    )


# Manual inventory adjustment
@transaction.atomic
def adjust_stock(
    *,
    product_id,
    quantity,
    kind,
    actor,
    note=''
):

    product = Product.objects.select_for_update().filter(

        pk=product_id,

        is_active=True

    ).first()


    if not product:

        raise ValidationError({
            'product': 'Active product not found'
        })


    if quantity <= 0 or kind not in ('IN', 'OUT'):

        raise ValidationError({
            'quantity': 'Positive quantity and IN/OUT required'
        })


    return apply_movement(

        product,

        quantity if kind == 'IN' else -quantity,

        kind,

        actor,

        note=note

    )