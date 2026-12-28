from django.contrib import admin
from apps.core.admin import TransactionAdmin
from .models import Payment
admin.site.register(Payment, TransactionAdmin)