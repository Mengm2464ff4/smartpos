from django.contrib import admin
from apps.core.admin import TransactionAdmin
from .models import StockMovement
admin.site.register(StockMovement, TransactionAdmin)