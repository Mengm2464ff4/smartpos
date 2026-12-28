import base64
import hashlib
import hmac

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


# Generate request time in UTC
def generate_request_time():

    return datetime.now(
        timezone.utc
    ).strftime('%Y%m%d%H%M%S')


# Generate PayWay signature
def generate_hash(values, api_key):

    message = ''.join(
        str(value) for value in values
    )

    signature = hmac.new(

        api_key.encode('utf-8'),

        message.encode('utf-8'),

        hashlib.sha512

    ).digest()

    return base64.b64encode(
        signature
    ).decode('utf-8')


# Get PayWay sandbox credentials
def get_payway_credentials():

    merchant_id = getattr(
        settings,
        'PAYWAY_MERCHANT_ID',
        ''
    )

    api_key = getattr(
        settings,
        'PAYWAY_API_KEY',
        ''
    )

    if not merchant_id or not api_key:

        raise ImproperlyConfigured(
            'PayWay sandbox credentials are missing.'
        )

    return merchant_id, api_key


# Build transaction verification request
def build_check_transaction_payload(
    transaction_id,
    req_time=None
):

    merchant_id, api_key = get_payway_credentials()

    if not transaction_id or len(transaction_id) > 20:

        raise ValueError(
            'Invalid PayWay transaction ID.'
        )

    req_time = req_time or generate_request_time()

    signature = generate_hash(

        [
            req_time,
            merchant_id,
            transaction_id
        ],

        api_key

    )

    return {

        'req_time': req_time,

        'merchant_id': merchant_id,

        'tran_id': transaction_id,

        'hash': signature

    }


# Build KHQR payment request
def build_generate_qr_payload(
    transaction_id,
    amount,
    req_time=None
):

    merchant_id, api_key = get_payway_credentials()

    # Validate transaction ID
    if not transaction_id or len(transaction_id) > 20:

        raise ValueError(
            'Invalid PayWay transaction ID.'
        )

    # Validate USD amount
    try:

        amount = Decimal(str(amount))

        if (
            not amount.is_finite()
            or amount < Decimal('0.01')
            or amount != amount.quantize(Decimal('0.01'))
        ):

            raise ValueError(
                'Invalid payment amount.'
            )

    except InvalidOperation:

        raise ValueError(
            'Invalid payment amount.'
        )

    # Convert amount to JSON-compatible number
    amount_number = (

        int(amount)

        if amount == amount.to_integral_value()

        else float(amount)

    )

    if Decimal(str(amount_number)) != amount:

        raise ValueError(
            'Payment amount precision error.'
        )

    req_time = req_time or generate_request_time()

    # Prepare KHQR request
    payload = {

        'req_time': req_time,

        'merchant_id': merchant_id,

        'tran_id': transaction_id,

        'amount': amount_number,

        'purchase_type': 'purchase',

        'payment_option': 'abapay_khqr',

        'currency': 'USD',

        'lifetime': 10,

        'extra_response_fields': [
            'checkout_qr_url'
        ]

    }

    # PayWay signature field order
    hash_fields = [

        'req_time',

        'merchant_id',

        'tran_id',

        'amount',

        'items',

        'first_name',

        'last_name',

        'email',

        'phone',

        'purchase_type',

        'payment_option',

        'callback_url',

        'return_deeplink',

        'currency',

        'custom_fields',

        'return_params',

        'payout',

        'lifetime',

        'qr_image_template',

        'credit_narration',

        'debit_narration',

        'extra_response_fields'

    ]

    hash_values = []

    for field in hash_fields:

        value = payload.get(field, '')

        if field == 'extra_response_fields':

            value = ','.join(value)

        hash_values.append(value)

    # Generate request signature
    payload['hash'] = generate_hash(
        hash_values,
        api_key
    )

    return payload