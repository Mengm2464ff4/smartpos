import hashlib
import secrets

from datetime import timedelta

from django.utils import timezone

from rest_framework.authentication import (
    BaseAuthentication,
    get_authorization_header
)

from rest_framework.exceptions import AuthenticationFailed

from .models import ShopSession


def digest(token):
    return hashlib.sha256(
        token.encode('ascii')
    ).hexdigest()


# Generate customer session
def issue_session(account):

    token = secrets.token_urlsafe(32)

    ShopSession.objects.filter(
        account=account,
        expires_at__lte=timezone.now()
    ).delete()

    ShopSession.objects.create(
        account=account,
        token_hash=digest(token),
        expires_at=timezone.now() + timedelta(hours=24)
    )

    return token


# Customer authentication
class ShopAuthentication(BaseAuthentication):

    def authenticate_header(self, request):
        return 'Shop'

    def authenticate(self, request):

        parts = get_authorization_header(request).split()

        if not parts:
            return None

        if len(parts) != 2 or parts[0].lower() != b'shop':
            raise AuthenticationFailed(
                'Customer sign-in required.'
            )

        try:
            token = parts[1].decode('ascii')

        except UnicodeDecodeError:
            raise AuthenticationFailed(
                'Invalid customer session.'
            )

        if len(token) > 100:
            raise AuthenticationFailed(
                'Invalid customer session.'
            )

        session = ShopSession.objects.select_related(
            'account'
        ).filter(
            token_hash=digest(token),
            expires_at__gt=timezone.now(),
            account__is_active=True
        ).first()

        if not session:
            raise AuthenticationFailed(
                'Customer session expired. Sign in again.'
            )

        return session.account, session