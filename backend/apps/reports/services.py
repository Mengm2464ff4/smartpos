from datetime import date
from decimal import Decimal
from django.db.models import Sum, F
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from apps.sales.models import Sale, SaleItem, Refund

ZERO = Decimal('0.00')
def parse_dates(params):
    try:
        start = date.fromisoformat(params['start']) if 'start' in params else timezone.localdate()
        end = date.fromisoformat(params['end']) if 'end' in params else timezone.localdate()
    except ValueError:
        raise ValidationError('Use YYYY-MM-DD dates')
    if start > end:
        raise ValidationError('start must not be after end')
    return start, end

def summary(start, end):
    dates = (start, end)
    sales = Sale.objects.filter(created_at__date__range=dates)
    refunds = Refund.objects.filter(created_at__date__range=dates)
    gross = sales.aggregate(value=Sum('total'))['value'] or ZERO
    refunded = refunds.aggregate(value=Sum('amount'))['value'] or ZERO
    cost = SaleItem.objects.filter(sale__in=sales).aggregate(value=Sum(F('unit_cost') * F('quantity')))['value'] or ZERO
    refund_cost = refunds.aggregate(value=Sum(F('item__unit_cost') * F('quantity')))['value'] or ZERO
    return {'start': start.isoformat(), 'end': end.isoformat(), 'sale_count': sales.count(),
        'sales_total': str(gross), 'refund_total': str(refunded), 'net_sales': str(gross-refunded),
        'estimated_gross_profit': str(gross-refunded-cost+refund_cost)}