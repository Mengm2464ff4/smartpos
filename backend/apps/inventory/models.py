from django.conf import settings
from django.db import models
from apps.products.models import Product

class StockMovement(models.Model):
    class Kind(models.TextChoices):
        IN = 'IN', 'Stock in'
        OUT = 'OUT', 'Stock out'
        PURCHASE = 'PURCHASE', 'Purchase'
        SALE = 'SALE', 'Sale'
        REFUND = 'REFUND', 'Refund'
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    kind = models.CharField(max_length=15, choices=Kind.choices)
    quantity = models.PositiveIntegerField()
    balance_after = models.PositiveIntegerField()
    reference = models.CharField(max_length=100, blank=True)
    note = models.CharField(max_length=250, blank=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['-id']
        constraints = [models.CheckConstraint(condition=models.Q(quantity__gt=0), name='movement_quantity_positive')]