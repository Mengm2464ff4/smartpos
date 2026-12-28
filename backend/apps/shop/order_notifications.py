import logging

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction


logger = logging.getLogger(__name__)


ORDER_MESSAGES = {

    'PENDING': (
        'Order received',
        'We have received your order. '
        'It is waiting for confirmation.'
    ),

    'CONFIRMED': (
        'Order confirmed',
        'Your order has been confirmed '
        'and is being prepared.'
    ),

    'OUT_FOR_DELIVERY': (
        'Your order is on its way!',
        'Your order has been dispatched for delivery.'
    ),

    'COMPLETED': (
        'Order completed',
        'Your order has been marked as completed. '
        'Thank you for shopping with us!'
    ),

    'CANCELLED': (
        'Order cancelled',
        'Your order has been cancelled.'
    )

}


def schedule_order_status_email(order):

    account = order.account

    # Only send notifications to active,
    # verified customer email addresses

    if (
        not account.is_active
        or not account.email
        or not account.email_verified_at
    ):
        return


    status = order.status

    notification = ORDER_MESSAGES.get(status)

    if not notification:
        return


    title, description = notification

    order_id = order.id

    order_number = str(order_id).zfill(6)

    recipient = account.email

    customer_name = account.name.strip() or 'Customer'


    tracking_url = (
        f'{settings.SHOP_FRONTEND_URL}'
        f'/shop/orders/{order_id}'
    )


    subject = (
        f'SmartPOS Fashion — {title} '
        f'#{order_number}'
    )


    message = (
        f'Hello {customer_name},\n\n'

        f'{description}\n\n'

        f'Order number: #{order_number}\n'
        f'Order status: {order.get_status_display()}\n'
        f'Order total: ${order.total:.2f}\n\n'

        f'Track your order:\n'
        f'{tracking_url}\n\n'

        'Thank you for shopping with SmartPOS Fashion.\n\n'

        'SmartPOS Fashion Team'
    )


    def send_notification():

        try:

            send_mail(
                subject=subject,
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[recipient],
                fail_silently=False
            )

        except Exception:

            logger.exception(
                'Failed to send order notification '
                'for order %s with status %s',
                order_id,
                status
            )


    # Send only after the database transaction succeeds

    transaction.on_commit(send_notification)