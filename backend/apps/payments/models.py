from django.db import models


class Payment(models.Model):

    class Method(models.TextChoices):

        CASH = 'CASH', 'Cash'

        DEMO_QR = 'DEMO_QR', 'Simulated QR'

        DEMO_CARD = 'DEMO_CARD', 'Simulated card'

        KHQR = 'KHQR', 'KHQR (Sandbox)'


    sale = models.OneToOneField(
        'sales.Sale',
        on_delete=models.PROTECT,
        related_name='payment'
    )

    method = models.CharField(
        max_length=15,
        choices=Method.choices
    )

    amount = models.DecimalField(
        max_digits=18,
        decimal_places=2
    )

    received = models.DecimalField(
        max_digits=18,
        decimal_places=2
    )

    change = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ['-id']