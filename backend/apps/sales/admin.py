from django.contrib import admin
from apps.core.admin import TransactionAdmin
from .models import Sale, SaleItem, Refund
admin.site.register(Sale, TransactionAdmin)
admin.site.register(SaleItem, TransactionAdmin)
admin.site.register(Refund, TransactionAdmin)