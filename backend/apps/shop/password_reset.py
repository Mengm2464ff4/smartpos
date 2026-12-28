import logging
import secrets

from datetime import timedelta

from django.contrib.auth.hashers import make_password
from django.db import transaction
from django.utils import timezone

from django.utils.crypto import (
    salted_hmac,
    constant_time_compare
)

from .models import (
    ShopAccount,
    ShopSession,
    PasswordResetCode
)

from .email_service import (
    send_password_reset_email,
    send_password_changed_email
)


logger = logging.getLogger(__name__)

OTP_EXPIRY_MINUTES = 5
MAX_ATTEMPTS = 5
RESEND_SECONDS = 60
MAX_SENDS_PER_HOUR = 5


class ResetRateLimit(Exception):
    pass


def make_reset_hash(account, code):

    value = (
        f'{account.pk}:'
        f'{account.password_hash}:'
        f'{code}'
    )

    return salted_hmac(
        'smartpos.password-reset',
        value,
        algorithm='sha256'
    ).hexdigest()
    
    
def request_password_reset(email):

    email = email.strip().lower()

    with transaction.atomic():

        record, _ = PasswordResetCode.objects.get_or_create(
            email=email
        )

        record = PasswordResetCode.objects.select_for_update().get(
            pk=record.pk
        )

        now = timezone.now()


        # Resend cooldown

        if (
            record.last_sent_at
            and now < record.last_sent_at
            + timedelta(seconds=RESEND_SECONDS)
        ):

            raise ResetRateLimit(
                'Please wait before requesting another code.'
            )


        # Hourly request limit

        if (
            not record.send_window_started_at
            or now >= record.send_window_started_at
            + timedelta(hours=1)
        ):

            record.send_window_started_at = now
            record.send_count = 0


        if record.send_count >= MAX_SENDS_PER_HOUR:

            raise ResetRateLimit(
                'Too many requests. Please try again later.'
            )


        account = ShopAccount.objects.filter(
            email=email,
            is_active=True,
            email_verified_at__isnull=False
        ).first()


        code = f'{secrets.randbelow(1000000):06d}'

        record.code_hash = (
            make_reset_hash(account, code)
            if account else ''
        )

        record.expires_at = now + timedelta(
            minutes=OTP_EXPIRY_MINUTES
        )

        record.attempts = 0

        record.last_sent_at = now

        record.send_count += 1

        record.save()


    # Only send email to eligible accounts

    if account:

        try:

            result = send_password_reset_email(
                email,
                code
            )

            if result != 1:

                logger.warning(
                    'Password reset email delivery failed.'
                )

        except OSError:

            logger.warning(
                'Password reset email delivery failed.'
            )
            
def reset_customer_password(email, code, password):

    email = email.strip().lower()

    with transaction.atomic():

        record = PasswordResetCode.objects.select_for_update().filter(
            email=email
        ).first()

        if (
            not record
            or not record.code_hash
            or not record.expires_at
            or record.expires_at <= timezone.now()
            or record.attempts >= MAX_ATTEMPTS
        ):

            return False


        account = ShopAccount.objects.select_for_update().filter(
            email=email,
            is_active=True,
            email_verified_at__isnull=False
        ).first()


        if not account:

            return False


        expected_hash = make_reset_hash(
            account,
            code
        )


        # Verify reset code

        if not constant_time_compare(
            expected_hash,
            record.code_hash
        ):

            record.attempts += 1

            record.save(
                update_fields=[
                    'attempts',
                    'updated_at'
                ]
            )

            return False


        # Update password securely

        account.password_hash = make_password(
            password
        )

        account.save(
            update_fields=['password_hash']
        )


        # Revoke existing customer sessions

        ShopSession.objects.filter(
            account=account
        ).delete()


        # Invalidate used OTP

        record.code_hash = ''

        record.expires_at = None

        record.save()


    # Notify customer after successful reset

    try:

        send_password_changed_email(email)

    except OSError:

        logger.warning(
            'Password change notification failed.'
        )


    return True