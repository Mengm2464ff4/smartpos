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
    help = 'Seed fashion bags and product variants'

    @transaction.atomic
    def handle(self, *args, **options):

        category, _ = Category.objects.get_or_create(
            name='Bags'
        )

        brand, _ = Brand.objects.get_or_create(
            name='SmartPOS Essentials'
        )

        bags = [
            {
                'name': 'Classic Canvas Tote Bag',
                'code': 'BAG-002',
                'colors': ['Beige', 'Black', 'White'],
                'cost': '8.00',
                'price': '19.99',
                'description': (
                    'A lightweight canvas tote bag '
                    'designed for everyday essentials.'
                ),
            },
            {
                'name': 'Urban Crossbody Bag',
                'code': 'BAG-003',
                'colors': ['Black', 'Brown', 'Beige'],
                'cost': '12.00',
                'price': '29.99',
                'description': (
                    'A stylish crossbody bag with '
                    'a convenient adjustable strap.'
                ),
            },
            {
                'name': 'Everyday Urban Backpack',
                'code': 'BAG-004',
                'colors': ['Black', 'Gray', 'Navy'],
                'cost': '15.00',
                'price': '34.99',
                'description': (
                    'A practical backpack for school, '
                    'work and everyday travel.'
                ),
            },
            {
                'name': 'Elegant Mini Handbag',
                'code': 'BAG-005',
                'colors': ['Beige', 'Black', 'Pink'],
                'cost': '9.00',
                'price': '22.99',
                'description': (
                    'A compact and elegant handbag '
                    'for casual and formal occasions.'
                ),
            },
            {
                'name': 'Weekend Travel Bag',
                'code': 'BAG-006',
                'colors': ['Brown', 'Black'],
                'cost': '23.00',
                'price': '49.99',
                'description': (
                    'A spacious travel bag designed '
                    'for weekend trips.'
                ),
            },
        ]

        created_styles = 0
        created_products = 0

        for item in bags:

            style, style_created = (
                FashionStyle.objects.get_or_create(
                    code=item['code'],
                    defaults={
                        'name': item['name'],
                        'brand': brand,
                        'description': item['description'],
                    },
                )
            )

            if style_created:
                created_styles += 1

            for color in item['colors']:

                size = 'One Size'

                sku = (
                    f"{item['code']}-"
                    f"{color.upper()}-ONE-SIZE"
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
                            'description': item['description'],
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
                f"\nCreated {created_styles} bag styles."
            )
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {created_products} bag variants."
            )
        )