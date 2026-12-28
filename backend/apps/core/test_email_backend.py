from unittest.mock import patch

import requests

from django.core.mail import send_mail
from django.test import SimpleTestCase, override_settings

from apps.core.email_backend import BrevoEmailError
from apps.shop.email_service import send_verification_email


@override_settings(
    EMAIL_BACKEND='apps.core.email_backend.BrevoEmailBackend',
    BREVO_API_KEY='TEST_KEY_ONLY',
    BREVO_SENDER_EMAIL='sender@example.com',
    BREVO_SENDER_NAME='SmartPOS Fashion',
    DEFAULT_FROM_EMAIL='sender@example.com'
)
class BrevoEmailBackendTests(SimpleTestCase):

    @patch('apps.core.email_backend.requests.post')
    def test_verification_email(self, mocked_post):

        mocked_post.return_value.status_code = 201

        mocked_post.return_value.json.return_value = {
            'messageId': 'test-message-id'
        }

        result = send_verification_email(
            'customer@example.com',
            '123456'
        )

        self.assertEqual(result, 1)

        mocked_post.assert_called_once()

        payload = mocked_post.call_args.kwargs['json']

        self.assertEqual(
            payload['to'][0]['email'],
            'customer@example.com'
        )

        self.assertIn('123456', payload['textContent'])


    @patch('apps.core.email_backend.requests.post')
    def test_rejected_email(self, mocked_post):

        mocked_post.return_value.status_code = 401

        with self.assertRaises(BrevoEmailError):

            send_verification_email(
                'customer@example.com',
                '123456'
            )


    @patch('apps.core.email_backend.requests.post')
    def test_network_failure(self, mocked_post):

        mocked_post.side_effect = requests.Timeout()

        with self.assertRaises(BrevoEmailError):

            send_verification_email(
                'customer@example.com',
                '123456'
            )


    @patch('apps.core.email_backend.requests.post')
    def test_silent_failure(self, mocked_post):

        mocked_post.return_value.status_code = 400

        result = send_mail(
            'Test',
            'Test message',
            'sender@example.com',
            ['customer@example.com'],
            fail_silently=True
        )

        self.assertEqual(result, 0)