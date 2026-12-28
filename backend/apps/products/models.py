from django.db import models
from django.core.validators import MinValueValidator
from decimal import Decimal

class Category(models.Model):
    name = models.CharField(
        max_length=120,
        unique=True
    )

    class Meta:
        verbose_name = 'Category'
        verbose_name_plural = 'Categories'
        ordering = ['name']


    def __str__(self):
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True)
    logo = models.ImageField(upload_to='brands/', blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class FashionStyle(models.Model):
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=60, unique=True)

    brand = models.ForeignKey(
        Brand,
        on_delete=models.PROTECT,
        related_name='styles',
        null=True,
        blank=True
    )

    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class Product(models.Model):

    # Product information
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='products'
    )

    style = models.ForeignKey(
        FashionStyle,
        on_delete=models.PROTECT,
        related_name='variants',
        null=True,
        blank=True
    )

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    sku = models.CharField(max_length=60, unique=True)

    barcode = models.CharField(
        max_length=80,
        unique=True,
        null=True,
        blank=True
    )

    # Fashion information
    size = models.CharField(
        max_length=30,
        blank=True,
        default=''
    )

    color = models.CharField(
        max_length=50,
        blank=True,
        default=''
    )

    # Pricing
    cost_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0'))]
    )

    selling_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0'))]
    )

    # Inventory
    stock_quantity = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)

    # Main product image
    image = models.ImageField(
        upload_to='products/',
        blank=True
    )

    # Status
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name', 'id']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    cost_price__gte=0,
                    selling_price__gte=0
                ),
                name='product_prices_nonnegative'
            ),

            models.UniqueConstraint(
                fields=['style', 'size', 'color'],
                condition=models.Q(style__isnull=False),
                name='unique_fashion_variant'
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(style__isnull=True)
                    |
                    (
                        ~models.Q(size='')
                        & ~models.Q(color='')
                    )
                ),
                name='fashion_variant_has_options'
            )
        ]

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='gallery'
    )

    image = models.ImageField(
        upload_to='products/gallery/'
    )

    alt_text = models.CharField(
        max_length=200,
        blank=True
    )

    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return f'{self.product.name} - Image {self.pk}'