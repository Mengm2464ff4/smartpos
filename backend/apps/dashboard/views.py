from django.db.models import F
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from apps.core.permissions import IsManager
from apps.products.models import Product
from apps.reports.services import summary
@api_view(['GET'])
@permission_classes([IsManager])
def dashboard(request):
    today = timezone.localdate()
    qs = Product.objects.filter(is_active=True)
    return Response({'today': summary(today, today), 'products': qs.count(),
        'low_stock': qs.filter(stock_quantity__lte=F('low_stock_threshold')).count()})