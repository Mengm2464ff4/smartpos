from django.db.models import F
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.core.permissions import IsManager
from apps.products.models import Product
from apps.products.serializers import ProductSerializer
from .models import StockMovement
from .serializers import MovementSerializer, AdjustmentSerializer
from .services import adjust_stock
class InventoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.all()
    serializer_class = MovementSerializer
    permission_classes = [IsManager]
    filterset_fields = ['product', 'kind']
    @action(detail=False, methods=['post'])
    def adjust(self, request):
        data = AdjustmentSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        item = adjust_stock(product_id=v['product'], quantity=v['quantity'], kind=v['kind'], actor=request.user, note=v.get('note', ''))
        return Response(MovementSerializer(item).data, status=status.HTTP_201_CREATED)
    @action(detail=False, methods=['get'], url_path='low-stock')
    def low_stock(self, request):
        qs = Product.objects.filter(is_active=True, stock_quantity__lte=F('low_stock_threshold'))
        page = self.paginate_queryset(qs)
        return self.get_paginated_response(ProductSerializer(page, many=True, context={'request': request}).data)