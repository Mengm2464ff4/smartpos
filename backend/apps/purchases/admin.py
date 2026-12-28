from django.contrib import admin
from apps.core.admin import TransactionAdmin
from .models import Purchase, PurchaseItem
admin.site.register(Purchase, TransactionAdmin)
admin.site.register(PurchaseItem, TransactionAdmin)