from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.db.models import F, Sum
from apps.core.permissions import IsManager
from apps.products.models import Product
from .services import parse_dates, summary
@api_view(['GET'])
@permission_classes([IsManager])
def sales_report(request):
    return Response(summary(*parse_dates(request.query_params)))
@api_view(['GET'])
@permission_classes([IsManager])
def inventory_report(request):
    qs = Product.objects.filter(is_active=True)
    value = qs.aggregate(total=Sum(F('cost_price') * F('stock_quantity')))['total'] or 0
    return Response({'products': qs.count(), 'units': qs.aggregate(total=Sum('stock_quantity'))['total'] or 0,
        'low_stock': qs.filter(stock_quantity__lte=F('low_stock_threshold')).count(), 'estimated_inventory_value': str(value)})