import os

import dj_database_url

from django.core.exceptions import ImproperlyConfigured

from .settings import *


# Require production environment variables
def required_env(name):

    value = os.environ.get(name, '').strip()

    if not value:

        raise ImproperlyConfigured(
            f'Missing production environment variable: {name}'
        )

    return value


def env_list(name):

    return [
        value.strip()
        for value in required_env(name).split(',')
        if value.strip()
    ]


# Production security
DEBUG = False

SECRET_KEY = required_env(
    'SMARTPOS_PROD_SECRET_KEY'
)

ALLOWED_HOSTS = env_list(
    'SMARTPOS_PROD_ALLOWED_HOSTS'
)

if '*' in ALLOWED_HOSTS:

    raise ImproperlyConfigured(
        'Wildcard production hosts are not allowed.'
    )


# Frontend connection
CORS_ALLOW_ALL_ORIGINS = False

CORS_ALLOWED_ORIGINS = env_list(
    'SMARTPOS_PROD_CORS_ORIGINS'
)

CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS.copy()


# Production PostgreSQL database
DATABASES = {

    'default': dj_database_url.parse(

        required_env('DATABASE_URL'),

        conn_max_age=60,

        conn_health_checks=True,

        ssl_require=True

    )

}


# Static files
STATIC_URL = '/static/'

STATIC_ROOT = BASE_DIR / 'staticfiles'


# WhiteNoise middleware
MIDDLEWARE = list(MIDDLEWARE)

whitenoise_middleware = (
    'whitenoise.middleware.WhiteNoiseMiddleware'
)

if whitenoise_middleware not in MIDDLEWARE:

    security_index = MIDDLEWARE.index(
        'django.middleware.security.SecurityMiddleware'
    )

    MIDDLEWARE.insert(
        security_index + 1,
        whitenoise_middleware
    )


# Static file storage
STORAGES = {

    **globals().get('STORAGES', {

        'default': {
            'BACKEND':
                'django.core.files.storage.FileSystemStorage'
        }

    }),

    'staticfiles': {
        'BACKEND':
            'whitenoise.storage.CompressedManifestStaticFilesStorage'
    }

}


# HTTPS and cookie protection
SESSION_COOKIE_SECURE = True

CSRF_COOKIE_SECURE = True

SECURE_SSL_REDIRECT = True

SECURE_CONTENT_TYPE_NOSNIFF = True

SECURE_REFERRER_POLICY = 'same-origin'

X_FRAME_OPTIONS = 'DENY'


# Start with a short HSTS duration
SECURE_HSTS_SECONDS = 300

SECURE_HSTS_INCLUDE_SUBDOMAINS = False

SECURE_HSTS_PRELOAD = False


# Keep payment integration disabled
PAYWAY_SANDBOX_ENABLED = False

PAYWAY_CHECKOUT_ENABLED = False

PAYWAY_MERCHANT_ID = ''

PAYWAY_API_KEY = ''

# Brevo transactional email
BREVO_API_KEY = required_env(
    'BREVO_API_KEY'
)

BREVO_SENDER_EMAIL = required_env(
    'BREVO_SENDER_EMAIL'
)

BREVO_SENDER_NAME = 'SmartPOS Fashion'

EMAIL_BACKEND = (
    'apps.core.email_backend.BrevoEmailBackend'
)

DEFAULT_FROM_EMAIL = (
    f'{BREVO_SENDER_NAME} <{BREVO_SENDER_EMAIL}>'
)


# Deployed storefront URL for order notifications
SHOP_FRONTEND_URL = required_env(
    'SMARTPOS_PROD_SHOP_FRONTEND_URL'
).rstrip('/')

# Cloudinary production media storage

INSTALLED_APPS = list(INSTALLED_APPS)

for app in ('cloudinary_storage', 'cloudinary'):

    if app not in INSTALLED_APPS:
        INSTALLED_APPS.append(app)


CLOUDINARY_STORAGE = {

    'CLOUD_NAME': required_env(
        'CLOUDINARY_CLOUD_NAME'
    ),

    'API_KEY': required_env(
        'CLOUDINARY_API_KEY'
    ),

    'API_SECRET': required_env(
        'CLOUDINARY_API_SECRET'
    ),

    'SECURE': True,

    'PREFIX': 'smartpos-media/',

    'MEDIA_TAG': 'smartpos-media',

}


# Use Cloudinary for uploaded images
# Keep WhiteNoise for static files

STORAGES = {

    **STORAGES,

    'default': {

        'BACKEND': (
            'cloudinary_storage.storage.MediaCloudinaryStorage'
        )

    }

}