from django.conf import settings
from django.core.mail import send_mail


def send_verification_email(email, code):

    subject = 'SmartPOS - Verify your email'

    message = f"""
Welcome to SmartPOS Fashion!

Your email verification code is:

{code}

This code will expire in 5 minutes.

Do not share this code with anyone.

If you did not request this code,
you can ignore this email.

Thank you,
SmartPOS Fashion
"""

    return send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False
    )
    
    
def send_password_reset_email(email, code):

    subject = 'SmartPOS - Reset your password'

    message = f"""
Hello,

We received a request to reset your SmartPOS password.

Your password reset code is:

{code}

This code expires in 5 minutes.

Do not share this code with anyone.

If you did not request a password reset,
you can ignore this email.

Thank you,
SmartPOS Fashion
"""

    return send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False
    )


def send_password_changed_email(email):

    return send_mail(
        subject='SmartPOS - Password updated',
        message=(
            'Your SmartPOS password has been changed. '
            'Contact support if you did not make this change.'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False
    )