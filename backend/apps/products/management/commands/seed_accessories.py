from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.products.models import (
    Category,
    Brand,
    FashionStyle,
    Product,
)


class Command(BaseCommand):
    help = 'Seed fashion accessories and variants'

    @transaction.atomic
    def handle(self, *args, **options):

        category, _ = Category.objects.get_or_create(
            name='Accessories'
        )

        brand, _ = Brand.objects.get_or_create(
            name='SmartPOS Essentials'
        )

        accessories = [
            {
                'name': 'Classic Sunglasses',
                'code': 'ACC-002',
                'colors': ['Black', 'Brown'],
                'sizes': ['One Size'],
                'cost': '6.00',
                'price': '14.99',
            },
            {
                'name': 'Leather Belt',
                'code': 'ACC-003',
                'colors': ['Black', 'Brown'],
                'sizes': ['S', 'M', 'L', 'XL'],
                'cost': '5.00',
                'price': '12.99',
            },
            {
                'name': 'Minimalist Wristwatch',
                'code': 'ACC-004',
                'colors': ['Black', 'Silver'],
                'sizes': ['One Size'],
                'cost': '14.00',
                'price': '29.99',
            },
            {
                'name': 'Casual Bucket Hat',
                'code': 'ACC-005',
                'colors': ['Black', 'Beige', 'White'],
                'sizes': ['One Size'],
                'cost': '5.00',
                'price': '11.99',
            },
            {
                'name': 'Classic Leather Wallet',
                'code': 'ACC-006',
                'colors': ['Black', 'Brown'],
                'sizes': ['One Size'],
                'cost': '7.00',
                'price': '15.99',
            },
            {
                'name': 'Stainless Steel Necklace',
                'code': 'ACC-007',
                'colors': ['Silver', 'Gold'],
                'sizes': ['One Size'],
                'cost': '5.00',
                'price': '12.99',
            },
        ]

        created_styles = 0
        created_products = 0

        for item in accessories:

            style, style_created = (
                FashionStyle.objects.get_or_create(
                    code=item['code'],
                    defaults={
                        'name': item['name'],
                        'brand': brand,
                    },
                )
            )

            if style_created:
                created_styles += 1

            for color in item['colors']:
                for size in item['sizes']:

                    sku = (
                        f"{item['code']}-"
                        f"{color.upper()}-"
                        f"{size.upper().replace(' ', '-')}"
                    )

                    product, created = (
                        Product.objects.get_or_create(
                            style=style,
                            color=color,
                            size=size,
                            defaults={
                                'name': item['name'],
                                'category': category,
                                'sku': sku,
                                'description': (
                                    f"Discover our {item['name']} "
                                    "from SmartPOS Essentials."
                                ),
                                'cost_price': Decimal(item['cost']),
                                'selling_price': Decimal(item['price']),
                                'stock_quantity': 0,
                                'low_stock_threshold': 5,
                                'is_active': True,
                            },
                        )
                    )

                    if created:
                        created_products += 1

                        self.stdout.write(
                            self.style.SUCCESS(
                                f"Created: {product.name} "
                                f"| {color} | {size} "
                                f"| ID: {product.id}"
                            )
                        )
                    else:
                        self.stdout.write(
                            f"Already exists: {product.sku}"
                        )

        self.stdout.write(
            self.style.SUCCESS(
                f"\nCreated {created_styles} fashion styles."
            )
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {created_products} product variants."
            )
        )