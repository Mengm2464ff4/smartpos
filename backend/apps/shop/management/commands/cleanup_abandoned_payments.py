from datetime import timedelta

from django.core.management.base import (
    BaseCommand,
    CommandError
)

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from rest_framework.exceptions import ValidationError

from apps.shop.models import (
    Order,
    OnlinePayment
)

from apps.shop.services import cancel_order


# Find payments that have never started a QR request
def eligible_payments(cutoff):

    return OnlinePayment.objects.filter(

        status=OnlinePayment.Status.CREATED,

        provider='PAYWAY',

        environment='SANDBOX',

        currency='USD',

        amount__gt=0,

        amount=F('order__total'),

        created_at__lte=cutoff,

        request_started_at__isnull=True,

        checkout_url='',

        provider_reference='',

        expires_at__isnull=True,

        verified_at__isnull=True,

        order__created_at__lte=cutoff,

        order__status=Order.Status.PENDING,

        order__payment_method=Order.PaymentMethod.KHQR,

        order__sale_id__isnull=True

    )


# Safely cancel an abandoned order
@transaction.atomic
def cancel_abandoned_order(order_id, cutoff):

    # Lock the order before checking payment
    order = Order.objects.select_for_update().filter(
        pk=order_id
    ).first()

    if not order:

        return False

    # Recheck eligibility after acquiring the order lock
    payment = eligible_payments(
        cutoff
    ).select_for_update().filter(
        order_id=order.id
    ).first()

    if not payment:

        return False

    # Reuse the existing safe cancellation service
    cancel_order(
        order.account,
        order.id
    )

    return True


class Command(BaseCommand):

    help = (
        'Find and safely cancel abandoned '
        'KHQR orders before payment initiation.'
    )


    def add_arguments(self, parser):

        parser.add_argument(

            '--minutes',

            type=int,

            default=30,

            help='Minimum age of abandoned payments.'

        )

        parser.add_argument(

            '--limit',

            type=int,

            default=100,

            help='Maximum orders to process.'

        )

        parser.add_argument(

            '--apply',

            action='store_true',

            help='Apply cancellation instead of previewing.'

        )


    def handle(self, *args, **options):

        minutes = options['minutes']

        limit = options['limit']

        apply_changes = options['apply']

        if minutes < 1:

            raise CommandError(
                'Minutes must be greater than zero.'
            )

        if not 1 <= limit <= 1000:

            raise CommandError(
                'Limit must be between 1 and 1000.'
            )

        cutoff = timezone.now() - timedelta(
            minutes=minutes
        )

        order_ids = list(

            eligible_payments(
                cutoff
            ).order_by(
                'created_at',
                'pk'
            ).values_list(
                'order_id',
                flat=True
            )[:limit]

        )

        self.stdout.write(
            f'Eligible abandoned orders: {len(order_ids)}'
        )

        if not order_ids:

            self.stdout.write(
                'No abandoned payments found.'
            )

            return

        # Preview mode: do not change the database
        if not apply_changes:

            self.stdout.write(
                self.style.WARNING(
                    'PREVIEW MODE - No database changes.'
                )
            )

            for order_id in order_ids:

                self.stdout.write(
                    f'Eligible order: #{order_id}'
                )

            return

        cancelled = 0

        skipped = 0

        for order_id in order_ids:

            try:

                success = cancel_abandoned_order(
                    order_id,
                    cutoff
                )

                if success:

                    cancelled += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f'Order #{order_id}: CANCELLED'
                        )
                    )

                else:

                    skipped += 1

            except ValidationError:

                skipped += 1

                self.stderr.write(
                    f'Order #{order_id}: cancellation refused.'
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'Cancelled: {cancelled}'
            )
        )

        self.stdout.write(
            f'Skipped: {skipped}'
        )