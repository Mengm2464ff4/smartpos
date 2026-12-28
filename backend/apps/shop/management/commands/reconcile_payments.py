from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from django.core.management.base import (
    BaseCommand,
    CommandError
)

from django.db.models import F
from django.utils import timezone

from apps.shop.models import (
    Order,
    OnlinePayment
)

from apps.shop.payment_service import (
    record_verified_payment
)

from apps.shop.payment_verification import (
    PaymentVerificationError
)

from apps.shop.payway_client import (
    PayWayRequestError
)

from apps.shop.payway_service import (
    get_payway_credentials
)


# Find payments that require verification
def pending_payments(cutoff):

    return OnlinePayment.objects.filter(

        status=OnlinePayment.Status.PENDING,

        provider='PAYWAY',

        environment='SANDBOX',

        currency='USD',

        amount__gt=0,

        amount=F('order__total'),

        request_started_at__isnull=False,

        request_started_at__lte=cutoff,

        order__payment_method=Order.PaymentMethod.KHQR,

        order__status=Order.Status.PENDING,

        order__sale_id__isnull=True

    )


class Command(BaseCommand):

    help = (
        'Reconcile initiated KHQR payments '
        'using server-side PayWay verification.'
    )


    def add_arguments(self, parser):

        parser.add_argument(
            '--minutes',
            type=int,
            default=1
        )

        parser.add_argument(
            '--limit',
            type=int,
            default=20
        )

        parser.add_argument(
            '--order-id',
            type=int,
            default=None
        )

        parser.add_argument(
            '--apply',
            action='store_true',
            help='Contact PayWay and record verified payments.'
        )


    def handle(self, *args, **options):

        minutes = options['minutes']

        limit = options['limit']

        order_id = options['order_id']

        apply_changes = options['apply']

        if minutes < 1:

            raise CommandError(
                'Minutes must be greater than zero.'
            )

        if not 1 <= limit <= 100:

            raise CommandError(
                'Limit must be between 1 and 100.'
            )

        # Protect actual PayWay requests
        if apply_changes:

            if getattr(
                settings,
                'PAYWAY_SANDBOX_ENABLED',
                False
            ) is not True:

                raise CommandError(
                    'PayWay sandbox integration is disabled.'
                )

            try:

                get_payway_credentials()

            except ImproperlyConfigured:

                raise CommandError(
                    'PayWay credentials are missing.'
                ) from None

        cutoff = timezone.now() - timedelta(
            minutes=minutes
        )

        queryset = pending_payments(cutoff)

        if order_id is not None:

            queryset = queryset.filter(
                order_id=order_id
            )

        payments = list(

            queryset.order_by(
                'request_started_at',
                'pk'
            ).values_list(
                'id',
                'order_id'
            )[:limit]

        )

        self.stdout.write(
            f'Payments requiring verification: {len(payments)}'
        )

        if not payments:

            self.stdout.write(
                'No pending payments found.'
            )

            return

        # Preview without contacting PayWay
        if not apply_changes:

            self.stdout.write(
                self.style.WARNING(
                    'PREVIEW MODE - No payment requests sent.'
                )
            )

            for payment_id, order_id in payments:

                self.stdout.write(
                    f'Order #{order_id}: Payment #{payment_id}'
                )

            return

        verified_count = 0

        existing_count = 0

        unresolved_count = 0

        # Verify each payment
        for payment_id, order_id in payments:

            try:

                payment, recorded = record_verified_payment(
                    payment_id
                )

                if recorded:

                    verified_count += 1

                    self.stdout.write(
                        self.style.SUCCESS(
                            f'Order #{order_id}: PAYMENT VERIFIED'
                        )
                    )

                else:

                    existing_count += 1

                    self.stdout.write(
                        f'Order #{order_id}: Already recorded'
                    )

            except (
                PaymentVerificationError,
                PayWayRequestError,
                ImproperlyConfigured,
                OnlinePayment.DoesNotExist,
                Order.DoesNotExist
            ):

                unresolved_count += 1

                self.stdout.write(
                    self.style.WARNING(
                        f'Order #{order_id}: Not recorded; '
                        'further verification required.'
                    )
                )

        self.stdout.write('')

        self.stdout.write(
            f'Newly verified: {verified_count}'
        )

        self.stdout.write(
            f'Already recorded: {existing_count}'
        )

        self.stdout.write(
            f'Unresolved: {unresolved_count}'
        )