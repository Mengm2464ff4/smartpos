from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.products.models import Product


class Command(BaseCommand):

    help = 'Generate size and color variants for a product'

    def add_arguments(self, parser):

        parser.add_argument('product_id', type=int)

        parser.add_argument(
            '--sizes',
            nargs='+',
            default=['XS', 'S', 'M', 'L', 'XL', 'XXL']
        )

        parser.add_argument(
            '--colors',
            nargs='+',
            default=['Black', 'White', 'Beige', 'Navy', 'Gray']
        )

    @transaction.atomic
    def handle(self, *args, **options):

        try:
            base = Product.objects.select_related(
                'style', 'category'
            ).get(pk=options['product_id'])

        except Product.DoesNotExist:
            raise CommandError('Product not found.')

        if not base.style:
            raise CommandError(
                'Assign a FashionStyle to this product first.'
            )

        created_count = 0

        for color in options['colors']:

            for size in options['sizes']:

                sku = (
                    f'F{base.style_id}-'
                    f'{color.upper()}-{size.upper()}'
                )

                product, created = Product.objects.get_or_create(
                    style=base.style,
                    color=color,
                    size=size,

                    defaults={
                        'name': base.name,
                        'category': base.category,
                        'description': base.description,
                        'sku': sku,
                        'cost_price': base.cost_price,
                        'selling_price': base.selling_price,
                        'low_stock_threshold': 5,
                        'is_active': True,
                    }
                )

                if created:
                    created_count += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f'Created: {color} - {size}'
                        )
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f'{created_count} new variants created.'
            )
        )