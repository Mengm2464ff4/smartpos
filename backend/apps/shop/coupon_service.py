from decimal import Decimal, ROUND_HALF_UP

from django.utils import timezone

from rest_framework.exceptions import ValidationError

from .models import Coupon, Order


def calculate_coupon_discount(coupon, subtotal, *, used_count):

    now = timezone.now()

    subtotal = Decimal(str(subtotal))

    # Check coupon status
    if not coupon.is_active:

        raise ValidationError({
            'coupon_code': 'This coupon is no longer active.'
        })


    # Check start date
    if coupon.starts_at > now:

        raise ValidationError({
            'coupon_code': 'This coupon is not available yet.'
        })


    # Check expiration date
    if coupon.expires_at and coupon.expires_at <= now:

        raise ValidationError({
            'coupon_code': 'This coupon has expired.'
        })


    # Check minimum purchase
    if subtotal < coupon.minimum_purchase:

        raise ValidationError({
            'coupon_code': (
                f'Minimum purchase of '
                f'${coupon.minimum_purchase:.2f} is required.'
            )
        })


    # Check usage limit
    if (
        coupon.usage_limit is not None
        and used_count >= coupon.usage_limit
    ):

        raise ValidationError({
            'coupon_code': 'This coupon has reached its usage limit.'
        })


    # Calculate percentage discount
    if coupon.discount_type == Coupon.DiscountType.PERCENTAGE:

        discount = (
            subtotal * coupon.discount_value
        ) / Decimal('100')


    # Calculate fixed discount
    else:

        discount = coupon.discount_value


    # Round to two decimal places
    discount = discount.quantize(
        Decimal('0.01'),
        rounding=ROUND_HALF_UP
    )


    # Prevent negative order totals
    discount = min(discount, subtotal)

    return discount

def resolve_coupon_discount(code, subtotal, *, lock=False):

    code = code.strip().upper()

    queryset = Coupon.objects.all()

    if lock:

        queryset = queryset.select_for_update()

    coupon = queryset.filter(
        code=code
    ).first()

    if not coupon:

        raise ValidationError({
            'coupon_code': 'Invalid coupon code.'
        })


    used_count = Order.objects.filter(
        coupon=coupon
    ).exclude(
        status=Order.Status.CANCELLED
    ).count()


    discount = calculate_coupon_discount(
        coupon,
        subtotal,
        used_count=used_count
    )


    if discount <= 0:

        raise ValidationError({
            'coupon_code': 'This coupon gives no discount.'
        })


    if discount >= subtotal:

        raise ValidationError({
            'coupon_code':
                'The order total must be greater than zero.'
        })


    return coupon, discount