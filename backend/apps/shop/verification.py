import hashlib
import secrets
import hmac

from datetime import timedelta

from django.contrib.auth.hashers import (
    make_password,
    check_password
)

from django.db import transaction
from django.utils import timezone

from .models import EmailVerification
from .email_service import send_verification_email


OTP_EXPIRY_MINUTES = 5

MAX_ATTEMPTS = 5

RESEND_SECONDS = 60

MAX_SENDS_PER_HOUR = 5


class VerificationError(Exception):
    pass


def request_verification_code(email):

    email = email.strip().lower()

    with transaction.atomic():

        record, _ = EmailVerification.objects.get_or_create(
            email=email
        )

        record = EmailVerification.objects.select_for_update().get(
            pk=record.pk
        )

        now = timezone.now()

        # Prevent rapid resend requests

        if (
            record.last_sent_at
            and now < record.last_sent_at + timedelta(
                seconds=RESEND_SECONDS
            )
        ):

            raise VerificationError(
                'Please wait before requesting another code.'
            )


        # Reset hourly sending limit

        if (
            not record.send_window_started_at
            or now >= record.send_window_started_at
            + timedelta(hours=1)
        ):

            record.send_window_started_at = now
            record.send_count = 0


        if record.send_count >= MAX_SENDS_PER_HOUR:

            raise VerificationError(
                'Too many requests. Please try again later.'
            )


        # Generate a secure random six-digit code

        code = f'{secrets.randbelow(1000000):06d}'


        # Store the hashed code

        record.code_hash = make_password(code)

        record.expires_at = now + timedelta(
            minutes=OTP_EXPIRY_MINUTES
        )

        record.attempts = 0

        record.last_sent_at = now

        record.send_count += 1

        record.registration_token_hash = ''

        record.registration_token_expires_at = None

        record.save()


    # Send email after saving the verification record
    if send_verification_email(email, code) != 1:

     raise OSError(
        'Verification email could not be sent.'
        )
    
def verify_email_code(email, code):

    email = email.strip().lower()

    with transaction.atomic():

        record = EmailVerification.objects.select_for_update().filter(
            email=email
        ).first()

        now = timezone.now()


        # Check whether the code exists and has expired

        if (
            not record
            or not record.code_hash
            or not record.expires_at
            or record.expires_at <= now
            or record.attempts >= MAX_ATTEMPTS
        ):

            return None


        # Check the OTP

        if not check_password(code, record.code_hash):

            record.attempts += 1

            record.save(
                update_fields=['attempts', 'updated_at']
            )

            return None


        # Create a temporary registration token

        token = secrets.token_urlsafe(32)

        record.registration_token_hash = hashlib.sha256(
            token.encode()
        ).hexdigest()

        record.registration_token_expires_at = (
            now + timedelta(minutes=10)
        )


        # Invalidate the used OTP

        record.code_hash = ''

        record.expires_at = None

        record.save()

        return token
        
        
        
def consume_registration_token(email, token):

    email = email.strip().lower()

    token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    with transaction.atomic():

        record = EmailVerification.objects.select_for_update().filter(
            email=email
        ).first()

        if (
            not record
            or not record.registration_token_hash
            or not record.registration_token_expires_at
            or record.registration_token_expires_at <= timezone.now()
        ):

            return False

        if not hmac.compare_digest(
            token_hash,
            record.registration_token_hash
        ):

            return False

        record.registration_token_hash = ''

        record.registration_token_expires_at = None

        record.save(
            update_fields=[
                'registration_token_hash',
                'registration_token_expires_at',
                'updated_at'
            ]
        )

        return True