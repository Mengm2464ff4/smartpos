from django.db import migrations, transaction


def sync_verified_shop_customers(apps, schema_editor):

    ShopAccount = apps.get_model(
        'shop',
        'ShopAccount'
    )

    Customer = apps.get_model(
        'customers',
        'Customer'
    )

    alias = schema_editor.connection.alias

    with transaction.atomic(using=alias):

        accounts = (
            ShopAccount.objects.using(alias)
            .select_for_update()
            .filter(
                is_active=True,
                email_verified_at__isnull=False,
                customer__isnull=True
            )
            .order_by('pk')
        )

        for account in accounts.iterator():

            customer = Customer.objects.using(alias).create(

                name=account.name,

                email=account.email,

                phone='',

                address='',

                is_active=True

            )

            account.customer_id = customer.pk

            account.save(
                using=alias,
                update_fields=['customer']
            )


class Migration(migrations.Migration):

    dependencies = [
        ('shop', '0012_alter_onlinepayment_status'),
    ]

    operations = [

        migrations.RunPython(
            sync_verified_shop_customers,
            migrations.RunPython.noop
        ),

    ]