from django.db import transaction

from rest_framework.exceptions import ValidationError

from apps.customers.models import Customer

from .models import ShopAccount


@transaction.atomic
def connect_pos_customer(account, *, order=None):

    locked_account = (
        ShopAccount.objects.select_for_update()
        .get(pk=account.pk)
    )

    # Only link verified active registrations
    # Preserve the existing order completion workflow
    if order is None:

        if (
            not locked_account.is_active
            or not locked_account.email_verified_at
        ):

            return None

    # Reuse the already linked customer
    if locked_account.customer_id:

        customer = Customer.objects.select_for_update().get(
            pk=locked_account.customer_id
        )

        if order is not None:

            if not customer.is_active:

                raise ValidationError({
                    'customer': 'Active customer not found.'
                })

            # Fill missing contact information
            # without overwriting existing details
            changed_fields = []

            if not customer.phone and order.phone:

                customer.phone = order.phone

                changed_fields.append('phone')

            if not customer.address and order.address:

                customer.address = order.address

                changed_fields.append('address')

            if changed_fields:

                customer.save(
                    update_fields=changed_fields
                )

        account.customer = customer

        return customer

    # Create a dedicated POS customer record
    customer = Customer.objects.create(

        name=(
            order.name
            if order is not None
            else locked_account.name
        ),

        email=locked_account.email,

        phone=(
            order.phone
            if order is not None
            else ''
        ),

        address=(
            order.address
            if order is not None
            else ''
        ),

        is_active=True

    )

    locked_account.customer = customer

    locked_account.save(
        update_fields=['customer']
    )

    account.customer = customer

    return customer