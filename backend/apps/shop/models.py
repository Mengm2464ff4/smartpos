from decimal import Decimal

from django.db import models
from django.utils import timezone

from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
    RegexValidator
)

from apps.customers.models import Customer
from apps.products.models import Product
from apps.sales.models import Sale


# Customer online account
class ShopAccount(models.Model):

    email = models.EmailField(unique=True)

    name = models.CharField(max_length=160)

    password_hash = models.CharField(max_length=128)

    is_active = models.BooleanField(default=True)

    customer = models.OneToOneField(
        Customer,
        null=True,
        blank=True,
        on_delete=models.SET_NULL
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    email_verified_at = models.DateTimeField(
        null=True,
        blank=True,
        editable=False
    )

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return self.email


# Customer authentication session
class ShopSession(models.Model):

    account = models.ForeignKey(
        ShopAccount,
        on_delete=models.CASCADE
    )

    token_hash = models.CharField(
        max_length=64,
        unique=True
    )

    expires_at = models.DateTimeField(
        db_index=True
    )


# Online order
class Order(models.Model):

    class PaymentMethod(models.TextChoices):

        CASH = 'CASH', 'Cash'
        KHQR = 'KHQR', 'KHQR Payment'

    class Status(models.TextChoices):

        PENDING = 'PENDING', 'Pending'

        CONFIRMED = 'CONFIRMED', 'Confirmed'

        OUT_FOR_DELIVERY = (
            'OUT_FOR_DELIVERY',
            'Out for delivery'
        )

        COMPLETED = 'COMPLETED', 'Completed'

        CANCELLED = 'CANCELLED', 'Cancelled'

    class Fulfillment(models.TextChoices):

        PICKUP = 'PICKUP', 'Store pickup'

        DELIVERY = 'DELIVERY', 'Delivery'

    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices,
        default=PaymentMethod.CASH
    )

    account = models.ForeignKey(
        ShopAccount,
        on_delete=models.PROTECT
    )

    order_key = models.UUIDField()

    request_hash = models.CharField(max_length=64)

    name = models.CharField(max_length=160)

    phone = models.CharField(max_length=30)

    address = models.CharField(
        max_length=500,
        blank=True
    )

    fulfillment = models.CharField(
        max_length=10,
        choices=Fulfillment.choices
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    coupon = models.ForeignKey(
        'Coupon',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name='orders',
        editable=False
    )

    coupon_code = models.CharField(
        max_length=50,
        blank=True,
        default='',
        editable=False
    )

    discount = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal('0.00'),
        editable=False
    )

    total = models.DecimalField(
        max_digits=18,
        decimal_places=2
    )

    sale = models.OneToOneField(
        Sale,
        null=True,
        blank=True,
        on_delete=models.PROTECT
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    @property
    def subtotal(self):

        return self.total + self.discount

    class Meta:

        ordering = ['-id']

        constraints = [
            models.UniqueConstraint(
                fields=['account', 'order_key'],
                name='unique_shop_order_key'
            )
        ]


# Individual products in an online order
class OrderItem(models.Model):

    order = models.ForeignKey(
        Order,
        related_name='items',
        on_delete=models.PROTECT
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT
    )

    product_name = models.CharField(
        max_length=200
    )

    quantity = models.PositiveIntegerField()

    unit_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    total = models.DecimalField(
        max_digits=18,
        decimal_places=2
    )


# Email verification
class EmailVerification(models.Model):

    email = models.EmailField(unique=True)

    code_hash = models.CharField(
        max_length=255,
        blank=True,
        default=''
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    attempts = models.PositiveSmallIntegerField(
        default=0
    )

    last_sent_at = models.DateTimeField(
        null=True,
        blank=True
    )

    send_window_started_at = models.DateTimeField(
        null=True,
        blank=True
    )

    send_count = models.PositiveSmallIntegerField(
        default=0
    )

    registration_token_hash = models.CharField(
        max_length=64,
        blank=True,
        default=''
    )

    registration_token_expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return self.email


# Password reset verification
class PasswordResetCode(models.Model):

    email = models.EmailField(unique=True)

    code_hash = models.CharField(
        max_length=64,
        blank=True,
        default=''
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    attempts = models.PositiveSmallIntegerField(
        default=0
    )

    last_sent_at = models.DateTimeField(
        null=True,
        blank=True
    )

    send_window_started_at = models.DateTimeField(
        null=True,
        blank=True
    )

    send_count = models.PositiveSmallIntegerField(
        default=0
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return self.email


# Customer wishlist
class WishlistItem(models.Model):

    account = models.ForeignKey(
        'ShopAccount',
        on_delete=models.CASCADE,
        related_name='wishlist_items'
    )

    product = models.ForeignKey(
        'products.Product',
        on_delete=models.CASCADE,
        related_name='wishlist_items'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ['-created_at', '-id']

        constraints = [
            models.UniqueConstraint(
                fields=['account', 'product'],
                name='unique_shop_wishlist_product'
            )
        ]

    def __str__(self):

        return f'{self.account.email} - {self.product.name}'


# Customer product review
class ProductReview(models.Model):

    account = models.ForeignKey(
        'ShopAccount',
        on_delete=models.CASCADE,
        related_name='reviews'
    )

    product = models.ForeignKey(
        'products.Product',
        on_delete=models.CASCADE,
        related_name='reviews'
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )

    title = models.CharField(
        max_length=120,
        blank=True
    )

    comment = models.TextField(
        max_length=1000
    )

    is_visible = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = ['-created_at', '-id']

        constraints = [

            models.UniqueConstraint(
                fields=['account', 'product'],
                name='unique_customer_product_review'
            ),

            models.CheckConstraint(
                condition=models.Q(
                    rating__gte=1,
                    rating__lte=5
                ),
                name='review_rating_between_1_and_5'
            )

        ]

    def __str__(self):

        return f'{self.product.name} - {self.rating}/5'


# Customer saved delivery address
class SavedAddress(models.Model):

    class Label(models.TextChoices):

        HOME = 'HOME', 'Home'
        OFFICE = 'OFFICE', 'Office'
        OTHER = 'OTHER', 'Other'

    account = models.ForeignKey(
        'ShopAccount',
        on_delete=models.CASCADE,
        related_name='addresses'
    )

    label = models.CharField(
        max_length=20,
        choices=Label.choices,
        default=Label.HOME
    )

    name = models.CharField(
        max_length=160
    )

    phone = models.CharField(
        max_length=30
    )

    address = models.TextField(
        max_length=500
    )

    is_default = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = [
            '-is_default',
            '-updated_at',
            '-id'
        ]

        constraints = [
            models.UniqueConstraint(
                fields=['account'],
                condition=models.Q(is_default=True),
                name='unique_default_shop_address'
            )
        ]

    def __str__(self):

        return f'{self.account.name} - {self.label}'


# Discount coupons
class Coupon(models.Model):

    class DiscountType(models.TextChoices):

        PERCENTAGE = 'PERCENTAGE', 'Percentage'

        FIXED = 'FIXED', 'Fixed Amount'

    code = models.CharField(
        max_length=50,
        unique=True,
        validators=[
            RegexValidator(
                regex=r'\A[A-Z0-9_-]+\Z',
                message=(
                    'Use uppercase letters, numbers, '
                    'hyphens or underscores.'
                )
            )
        ]
    )

    description = models.TextField(
        blank=True,
        default=''
    )

    discount_type = models.CharField(
        max_length=20,
        choices=DiscountType.choices,
        default=DiscountType.PERCENTAGE
    )

    discount_value = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    minimum_purchase = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00')
    )

    usage_limit = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text='Leave empty for unlimited usage.'
    )

    starts_at = models.DateTimeField(
        default=timezone.now
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    is_active = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ['-created_at']

        constraints = [

            models.CheckConstraint(
                condition=models.Q(
                    discount_value__gt=0
                ),
                name='coupon_discount_positive'
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(discount_type='FIXED') |
                    models.Q(
                        discount_type='PERCENTAGE',
                        discount_value__lte=100
                    )
                ),
                name='coupon_valid_discount_type_value'
            ),

            models.CheckConstraint(
                condition=models.Q(
                    minimum_purchase__gte=0
                ),
                name='coupon_minimum_nonnegative'
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(usage_limit__isnull=True) |
                    models.Q(usage_limit__gt=0)
                ),
                name='coupon_valid_usage_limit'
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(expires_at__isnull=True) |
                    models.Q(
                        expires_at__gt=models.F('starts_at')
                    )
                ),
                name='coupon_valid_date_range'
            )

        ]

    def __str__(self):

        return self.code


# Compatibility with existing imports
PaymentMethod = Order.PaymentMethod


# Online Payment
class OnlinePayment(models.Model):

    class Status(models.TextChoices):

        CREATED = 'CREATED', 'Created'

        PENDING = 'PENDING', 'Pending'

        PAID = 'PAID', 'Paid'

        FAILED = 'FAILED', 'Failed'

        EXPIRED = 'EXPIRED', 'Expired'

        REVIEW = 'REVIEW', 'Requires Review'

        REFUNDED = 'REFUNDED', 'Refunded'

        CANCELLED = 'CANCELLED', 'Cancelled before request'
        
    checkout_url = models.URLField(
        max_length=2048,
        blank=True,
        default=''
    )

    request_started_at = models.DateTimeField(
        null=True,
        blank=True,
        editable=False
    )
    order = models.OneToOneField(
        'Order',
        on_delete=models.PROTECT,
        related_name='online_payment'
    )

    transaction_id = models.CharField(
        max_length=20,
        unique=True
    )

    provider = models.CharField(
        max_length=30,
        default='PAYWAY'
    )

    environment = models.CharField(
        max_length=20,
        default='SANDBOX',
        editable=False
    )

    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2
    )

    currency = models.CharField(
        max_length=3,
        default='USD'
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CREATED
    )

    provider_reference = models.CharField(
        max_length=100,
        blank=True,
        default=''
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    verified_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = ['-created_at']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(amount__gt=0),
                name='online_payment_positive_amount'
            )
        ]

    def __str__(self):

        return f'{self.transaction_id} - {self.status}'


# Stock Reservation
class StockReservation(models.Model):

    class Status(models.TextChoices):

        ACTIVE = 'ACTIVE', 'Reserved'

        CONSUMED = 'CONSUMED', 'Consumed'

        RELEASED = 'RELEASED', 'Released'

    order_item = models.OneToOneField(
        'OrderItem',
        on_delete=models.PROTECT,
        related_name='stock_reservation'
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = ['-created_at']

    def __str__(self):

        return f'Order item {self.order_item_id} - {self.status}'