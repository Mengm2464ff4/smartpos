from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.products.models import (
    Category,
    Brand,
    FashionStyle,
    Product,
)


PRODUCTS = [
    {
        'name': 'Classic Cotton Polo Shirt',
        'code': 'POLO-001',
        'category': 'Men',
        'description': 'Soft cotton polo shirt with a classic collar.',
        'sizes': ['S', 'M', 'L', 'XL', 'XXL'],
        'colors': ['Black', 'White', 'Navy'],
        'cost': '6.00',
        'price': '14.99',
    },
    {
        'name': 'Relaxed Fit Cargo Trousers',
        'code': 'CARGO-001',
        'category': 'Men',
        'description': 'Relaxed trousers with practical cargo pockets.',
        'sizes': ['28', '30', '32', '34', '36'],
        'colors': ['Black', 'Beige', 'Olive'],
        'cost': '12.00',
        'price': '27.99',
    },
    {
        'name': 'Modern Linen Blazer',
        'code': 'BLAZER-001',
        'category': 'Women',
        'description': 'Elegant linen blazer with a relaxed silhouette.',
        'sizes': ['XS', 'S', 'M', 'L', 'XL'],
        'colors': ['Beige', 'Black'],
        'cost': '15.00',
        'price': '35.99',
    },
    {
        'name': 'Casual Summer Dress',
        'code': 'DRESS-001',
        'category': 'Women',
        'description': 'Lightweight dress designed for everyday comfort.',
        'sizes': ['XS', 'S', 'M', 'L', 'XL'],
        'colors': ['White', 'Pink'],
        'cost': '10.00',
        'price': '24.99',
    },
    {
        'name': 'Kids Cotton T-Shirt',
        'code': 'KIDS-TSH-001',
        'category': 'Kids',
        'description': 'Comfortable cotton T-shirt for everyday activities.',
        'sizes': ['2Y', '4Y', '6Y', '8Y'],
        'colors': ['Blue', 'White'],
        'cost': '4.00',
        'price': '9.99',
    },
    {
        'name': 'Kids Casual Hoodie',
        'code': 'KIDS-HOD-001',
        'category': 'Kids',
        'description': 'Soft casual hoodie with comfortable sleeves.',
        'sizes': ['4Y', '6Y', '8Y', '10Y'],
        'colors': ['Gray', 'Pink'],
        'cost': '7.00',
        'price': '18.99',
    },
    {
        'name': 'Classic Court Sneakers',
        'code': 'SHOES-001',
        'category': 'Shoes',
        'description': 'Minimal everyday sneakers with a comfortable sole.',
        'sizes': ['38', '39', '40', '41', '42', '43', '44'],
        'colors': ['White', 'Black'],
        'cost': '14.00',
        'price': '32.99',
    },
    {
        'name': 'Everyday Shoulder Bag',
        'code': 'BAG-001',
        'category': 'Bags',
        'description': 'Minimal shoulder bag for everyday essentials.',
        'sizes': ['One Size'],
        'colors': ['Brown', 'Black'],
        'cost': '10.00',
        'price': '24.99',
    },
    {
        'name': 'Classic Baseball Cap',
        'code': 'CAP-001',
        'category': 'Accessories',
        'description': 'Casual baseball cap with an adjustable strap.',
        'sizes': ['One Size'],
        'colors': ['Black', 'Beige'],
        'cost': '3.00',
        'price': '8.99',
    },
]


class Command(BaseCommand):

    help = 'Create demonstration fashion products and variants'

    @transaction.atomic
    def handle(self, *args, **options):

        brand, _ = Brand.objects.get_or_create(
            name='SmartPOS Essentials',
            defaults={
                'description': 'Modern everyday fashion',
                'is_active': True,
            }
        )

        created_count = 0

        for item in PRODUCTS:

            category, _ = Category.objects.get_or_create(
                name=item['category']
            )

            style, _ = FashionStyle.objects.get_or_create(
                code=item['code'],
                defaults={
                    'name': item['name'],
                    'brand': brand,
                    'description': item['description'],
                }
            )

            if style.name != item['name']:
                raise CommandError(
                    f"Style code already used: {item['code']}"
                )

            for color in item['colors']:

                photo_product = None

                preferred_size = (
                    'M' if 'M' in item['sizes']
                    else item['sizes'][0]
                )

                for size in item['sizes']:

                    sku = (
                        f"{item['code']}-"
                        f"{color.upper()}-"
                        f"{size.upper().replace(' ', '-')}"
                    )

                    product, created = Product.objects.get_or_create(
                        style=style,
                        color=color,
                        size=size,
                        defaults={
                            'category': category,
                            'name': item['name'],
                            'description': item['description'],
                            'sku': sku,
                            'cost_price': Decimal(item['cost']),
                            'selling_price': Decimal(item['price']),
                            'low_stock_threshold': 5,
                            'is_active': True,
                        }
                    )

                    if product.category_id != category.id:
                        raise CommandError(
                            f"Category mismatch: {product.sku}"
                        )

                    if created:
                        created_count += 1

                    if size == preferred_size:
                        photo_product = product

                if photo_product:
                    self.stdout.write(
                        f"{item['name']} | {color} | "
                        f"Upload images: "
                        f"http://127.0.0.1:8000/admin/products/"
                        f"product/{photo_product.id}/change/"
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f'{created_count} new variants created.'
            )
        )