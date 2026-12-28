import requests

from email.utils import parseaddr

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.mail.backends.base import BaseEmailBackend
from django.core.validators import validate_email


class BrevoEmailError(Exception):
    pass


class BrevoEmailBackend(BaseEmailBackend):

    API_URL = 'https://api.brevo.com/v3/smtp/email'

    def send_messages(self, email_messages):

        if not email_messages:
            return 0

        sent_count = 0

        for message in email_messages:

            if not message.recipients():
                continue

            try:

                self._send_message(message)

            except BrevoEmailError:

                if not self.fail_silently:
                    raise

            else:

                sent_count += 1

        return sent_count


    def _send_message(self, message):

        api_key = getattr(
            settings,
            'BREVO_API_KEY',
            ''
        )

        sender_email = getattr(
            settings,
            'BREVO_SENDER_EMAIL',
            ''
        )

        sender_name = getattr(
            settings,
            'BREVO_SENDER_NAME',
            'SmartPOS Fashion'
        )

        if not api_key or not sender_email:

            raise BrevoEmailError(
                'Brevo email credentials are missing.'
            )

        # Support the existing SmartPOS plain-text
        # transactional emails.

        if (
            len(message.to) != 1
            or message.cc
            or message.bcc
            or message.reply_to
            or message.attachments
            or message.extra_headers
            or getattr(message, 'alternatives', [])
            or message.content_subtype != 'plain'
        ):

            raise BrevoEmailError(
                'Unsupported email format.'
            )

        recipient = parseaddr(message.to[0])[1]

        from_email = parseaddr(message.from_email)[1]

        if from_email.lower() != sender_email.lower():

            raise BrevoEmailError(
                'Email sender does not match the configured sender.'
            )

        try:

            validate_email(recipient)

            validate_email(sender_email)

        except ValidationError:

            raise BrevoEmailError(
                'Invalid email address.'
            ) from None

        if '\r' in message.subject or '\n' in message.subject:

            raise BrevoEmailError(
                'Invalid email subject.'
            )

        payload = {

            'sender': {
                'name': sender_name,
                'email': sender_email
            },

            'to': [
                {'email': recipient}
            ],

            'subject': message.subject,

            'textContent': message.body

        }

        try:

            response = requests.post(

                self.API_URL,

                json=payload,

                headers={
                    'api-key': api_key,
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },

                timeout=(3.05, 8),

                allow_redirects=False

            )

        except requests.RequestException:

            raise BrevoEmailError(
                'Unable to connect to the Brevo email service.'
            ) from None

        if response.status_code != 201:

            raise BrevoEmailError(
                f'Brevo email request failed '
                f'(HTTP {response.status_code}).'
            )

        try:

            data = response.json()

        except ValueError:

            raise BrevoEmailError(
                'Invalid response from Brevo.'
            ) from None

        if (
            not isinstance(data, dict)
            or not data.get('messageId')
        ):

            raise BrevoEmailError(
                'Brevo did not confirm email acceptance.'
            )