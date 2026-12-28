import requests

from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from urllib.parse import urlsplit

from .payway_service import (
    build_generate_qr_payload,
    build_check_transaction_payload
)


# Sandbox endpoints
SANDBOX_BASE_URL = (
    'https://checkout-sandbox.payway.com.kh'
)

GENERATE_QR_URL = (
    f'{SANDBOX_BASE_URL}'
    '/api/payment-gateway/v1/payments/generate-qr'
)

CHECK_TRANSACTION_URL = (
    f'{SANDBOX_BASE_URL}'
    '/api/payment-gateway/v1/payments/check-transaction-2'
)


# Custom payment gateway exception
class PayWayRequestError(Exception):
    pass

# Validate hosted PayWay checkout URL
def validate_checkout_url(url):

    if (
        not isinstance(url, str)
        or not url
        or len(url) > 2048
        or any(
            char.isspace()
            or ord(char) < 32
            or ord(char) == 127
            for char in url
        )
        or '\\' in url
    ):

        raise PayWayRequestError(
            'Invalid checkout URL.'
        )

    try:

        parsed = urlsplit(url)

    except ValueError:

        raise PayWayRequestError(
            'Invalid checkout URL.'
        ) from None

    if (
        parsed.scheme != 'https'
        or parsed.netloc != 'qrapi.payway.com.kh'
        or not parsed.path
        or parsed.path == '/'
        or parsed.fragment
    ):

        raise PayWayRequestError(
            'Untrusted PayWay checkout URL.'
        )

    return url
# Send JSON request to PayWay
def _post_sandbox_json(url, payload):

    if not getattr(
        settings,
        'PAYWAY_SANDBOX_ENABLED',
        False
    ):

        raise ImproperlyConfigured(
            'PayWay sandbox integration is disabled.'
        )

    if url not in (
        GENERATE_QR_URL,
        CHECK_TRANSACTION_URL
    ):

        raise PayWayRequestError(
            'Invalid payment gateway endpoint.'
        )

    try:

        response = requests.post(

            url,

            json=payload,

            headers={
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },

            timeout=(5, 15),

            allow_redirects=False

        )

    except requests.RequestException:

        raise PayWayRequestError(
            'Unable to confirm the PayWay request result.'
        ) from None

    if response.status_code != 200:

        raise PayWayRequestError(
            'PayWay returned an unsuccessful HTTP response.'
        )

    try:

        data = response.json(
            parse_float=Decimal
        )

    except ValueError:

        raise PayWayRequestError(
            'Invalid JSON response from PayWay.'
        ) from None

    if not isinstance(data, dict):

        raise PayWayRequestError(
            'Unexpected PayWay response.'
        )

    return data


# Generate KHQR payment request
def request_khqr(transaction_id, amount):

    
    payload = build_generate_qr_payload(
        transaction_id=transaction_id,
        amount=amount
    )

    data = _post_sandbox_json(
        GENERATE_QR_URL,
        payload
    )

    status = data.get('status')

    if (
        not isinstance(status, dict)
        or str(status.get('code')) != '0'
    ):

        raise PayWayRequestError(
            'PayWay did not confirm QR generation.'
        )

    try:

        response_amount = Decimal(
            str(data.get('amount'))
        )

        expected_amount = Decimal(
            str(payload['amount'])
        )

    except InvalidOperation:

        raise PayWayRequestError(
            'Invalid payment amount returned by PayWay.'
        ) from None

    if (
        not response_amount.is_finite()
        or response_amount != expected_amount
    ):

        raise PayWayRequestError(
            'Payment amount does not match.'
        )

    if data.get('currency') != payload['currency']:

        raise PayWayRequestError(
            'Payment currency does not match.'
        )

    validate_checkout_url(
        data.get('checkout_qr_url')
    )

    return data


# Verify transaction status
def query_transaction(transaction_id):

    payload = build_check_transaction_payload(
        transaction_id
    )

    return _post_sandbox_json(
        CHECK_TRANSACTION_URL,
        payload
    )
