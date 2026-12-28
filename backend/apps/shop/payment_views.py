from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.exceptions import (
    APIException,
    ValidationError
)

from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .views import CustomerView

from .models import Order, OnlinePayment

from .payment_initiation import initiate_khqr_payment

from .payment_service import record_verified_payment

from .payment_verification import PaymentVerificationError

from .payway_client import (
    PayWayRequestError,
    validate_checkout_url
)


# Payment API exceptions
class PaymentUnavailable(APIException):

    status_code = 503

    default_detail = 'Online payment is currently unavailable.'


class PaymentConflict(APIException):

    status_code = 409

    default_detail = 'Payment could not be confirmed.'


# Limit payment requests
class PaymentInitiationThrottle(UserRateThrottle):

    scope = 'shop_payment_initiation'

    rate = '5/minute'


class PaymentVerificationThrottle(UserRateThrottle):

    scope = 'shop_payment_verification'

    rate = '6/minute'


class PaymentStatusThrottle(UserRateThrottle):

    scope = 'shop_payment_status'

    rate = '60/minute'


# Check payment feature flags
def checkout_enabled():

    return bool(
        getattr(
            settings,
            'PAYWAY_SANDBOX_ENABLED',
            False
        )
        and getattr(
            settings,
            'PAYWAY_CHECKOUT_ENABLED',
            False
        )
    )


def require_enabled():

    if not checkout_enabled():

        raise PaymentUnavailable()


# Find an order belonging to the signed-in customer
def get_customer_order(request, pk):

    order = get_object_or_404(
        Order.objects.filter(
            account=request.user
        ),
        pk=pk
    )

    if order.payment_method != Order.PaymentMethod.KHQR:

        raise ValidationError({
            'payment_method':
                'This order does not use KHQR payment.'
        })

    return order


# Retrieve payment information
def get_payment(order):

    payment = OnlinePayment.objects.filter(
        order_id=order.id
    ).first()

    if payment is None:

        return None

    if (
        payment.provider != 'PAYWAY'
        or payment.environment != 'SANDBOX'
        or payment.currency != 'USD'
        or payment.amount != order.total
    ):

        raise PaymentConflict(
            'Payment details require manual review.'
        )

    if (
        payment.status == OnlinePayment.Status.PAID
        and (
            not payment.verified_at
            or not payment.provider_reference
            or order.status == Order.Status.CANCELLED
        )
    ):

        raise PaymentConflict(
            'Payment requires reconciliation.'
        )

    return payment


# Prepare safe payment response
def payment_response(order):

    payment = get_payment(order)

    enabled = checkout_enabled()

    pending_order = (
        order.status == Order.Status.PENDING
    )

    if payment is None:

        return {
            'order_id': order.id,
            'payment_method': order.payment_method,
            'order_status': order.status,
            'status': 'NOT_STARTED',
            'amount': str(order.total),
            'currency': 'USD',
            'checkout_url': None,
            'expires_at': None,
            'verified_at': None,
            'checkout_enabled': enabled,
            'can_initiate': enabled and pending_order,
            'can_verify': False
        }

    checkout_url = None

    # Never expose paid or expired QR pages
    if (
        enabled
        and pending_order
        and payment.status == OnlinePayment.Status.PENDING
        and payment.checkout_url
        and payment.request_started_at
        and payment.expires_at
        and payment.expires_at > timezone.now()
    ):

        try:

            checkout_url = validate_checkout_url(
                payment.checkout_url
            )

        except PayWayRequestError:

            checkout_url = None

    return {

        'order_id': order.id,

        'payment_method': order.payment_method,

        'order_status': order.status,

        'status': payment.status,

        'amount': str(payment.amount),

        'currency': payment.currency,

        'checkout_url': checkout_url,

        'expires_at': (
            payment.expires_at.isoformat()
            if payment.expires_at
            else None
        ),

        'verified_at': (
            payment.verified_at.isoformat()
            if payment.verified_at
            else None
        ),

        'checkout_enabled': enabled,

        'can_initiate': (
            enabled
            and pending_order
            and payment.status == OnlinePayment.Status.CREATED
        ),

        'can_verify': bool(
            enabled
            and pending_order
            and payment.status == OnlinePayment.Status.PENDING
            and payment.request_started_at
        )

    }


# GET: Retrieve payment status
class CustomerPaymentStatus(CustomerView):

    throttle_classes = [
        PaymentStatusThrottle
    ]

    def get(self, request, pk):

        order = get_customer_order(
            request,
            pk
        )

        return Response(
            payment_response(order)
        )


# POST: Initiate KHQR payment
class CustomerPaymentInitiate(CustomerView):

    throttle_classes = [
        PaymentInitiationThrottle
    ]

    def post(self, request, pk):

        order = get_customer_order(
            request,
            pk
        )

        require_enabled()

        try:

            initiate_khqr_payment(
                request.user,
                order.id
            )

        except (
            ImproperlyConfigured,
            PayWayRequestError
        ):

            raise PaymentUnavailable() from None

        order.refresh_from_db()

        return Response(
            payment_response(order)
        )


# POST: Verify KHQR payment
class CustomerPaymentVerify(CustomerView):

    throttle_classes = [
        PaymentVerificationThrottle
    ]

    def post(self, request, pk):

        order = get_customer_order(
            request,
            pk
        )

        require_enabled()

        payment = get_payment(order)

        if payment is None:

            raise ValidationError({
                'payment':
                    'Payment has not been initiated.'
            })

        # Already verified: return the saved payment status
        if payment.status == OnlinePayment.Status.PAID:

            return Response(
                payment_response(order)
            )

        if (
            order.status != Order.Status.PENDING
            or payment.status != OnlinePayment.Status.PENDING
            or not payment.request_started_at
        ):

            raise PaymentConflict(
                'Payment is not ready for verification.'
            )

        try:

            record_verified_payment(
                payment.id
            )

        except PaymentVerificationError:

            raise PaymentConflict(
                'Payment could not be confirmed. '
                'Please check its status again later.'
            ) from None

        except (
            PayWayRequestError,
            ImproperlyConfigured
        ):

            raise PaymentUnavailable() from None

        order.refresh_from_db()

        return Response(
            payment_response(order)
        )