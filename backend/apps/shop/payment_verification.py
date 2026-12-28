from decimal import Decimal, InvalidOperation

from .payway_client import query_transaction


# Payment verification exception
class PaymentVerificationError(Exception):

    pass


# Safely parse monetary values
def parse_amount(value):

    try:

        amount = Decimal(str(value))

    except (InvalidOperation, ValueError, TypeError):

        raise PaymentVerificationError(
            'Invalid payment amount.'
        ) from None

    if not amount.is_finite():

        raise PaymentVerificationError(
            'Invalid payment amount.'
        )

    return amount


# Validate PayWay transaction response
def validate_paid_response(
    response,
    transaction_id,
    amount,
    currency='USD'
):

    if not isinstance(response, dict):

        raise PaymentVerificationError(
            'Invalid payment response.'
        )

    status = response.get('status')

    data = response.get('data')

    if (
        not isinstance(status, dict)
        or not isinstance(data, dict)
    ):

        raise PaymentVerificationError(
            'Payment response is incomplete.'
        )

    # Check API response status
    if status.get('code') != '00':

        raise PaymentVerificationError(
            'PayWay verification was unsuccessful.'
        )

    # Check transaction identity
    if status.get('tran_id') != transaction_id:

        raise PaymentVerificationError(
            'Transaction ID does not match.'
        )

    # Confirm successful payment
    if (
        str(data.get('payment_status_code')) != '0'
        or data.get('payment_status') != 'APPROVED'
    ):

        raise PaymentVerificationError(
            'Payment is not approved.'
        )

    # Verify amount
    expected_amount = parse_amount(amount)

    if expected_amount <= 0:

        raise PaymentVerificationError(
            'Invalid expected amount.'
        )

    amount_fields = [
        'original_amount',
        'total_amount',
        'payment_amount'
    ]

    for field in amount_fields:

        if parse_amount(data.get(field)) != expected_amount:

            raise PaymentVerificationError(
                'Payment amount does not match.'
            )

    # Verify currency
    if (
        currency != 'USD'
        or data.get('payment_currency') != currency
    ):

        raise PaymentVerificationError(
            'Payment currency does not match.'
        )

    if (
        'original_currency' in data
        and data['original_currency'] != currency
    ):

        raise PaymentVerificationError(
            'Original currency does not match.'
        )

    # Prevent accepting refunded payments
    if parse_amount(data.get('refund_amount')) != 0:

        raise PaymentVerificationError(
            'This payment has been refunded.'
        )

    # Check unexpected provider discount
    if parse_amount(data.get('discount_amount')) != 0:

        raise PaymentVerificationError(
            'Unexpected payment discount.'
        )

    approval_code = data.get('apv')

    if (
        not isinstance(approval_code, str)
        or not approval_code.strip()
        or len(approval_code) > 100
    ):

        raise PaymentVerificationError(
            'Payment approval reference is missing or invalid.'
        )

    return {

        'transaction_id': transaction_id,

        'amount': expected_amount,

        'currency': currency,

        'provider_reference': approval_code

    }


# Verify payment directly with PayWay sandbox
def verify_sandbox_payment(payment):

    if (
        payment.provider != 'PAYWAY'
        or payment.environment != 'SANDBOX'
    ):

        raise PaymentVerificationError(
            'Invalid payment provider or environment.'
        )

    response = query_transaction(
        payment.transaction_id
    )

    return validate_paid_response(

        response=response,

        transaction_id=payment.transaction_id,

        amount=payment.amount,

        currency=payment.currency

    )
