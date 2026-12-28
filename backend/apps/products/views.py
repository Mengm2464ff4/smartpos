from django.db import transaction
from rest_framework import viewsets, mixins
from apps.core.permissions import ManagerWrite, manager
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer

class CategoryViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [ManagerWrite]
    search_fields = ['name']

class ProductViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [ManagerWrite]
    search_fields = ['name', 'sku', 'barcode']
    filterset_fields = ['category', 'is_active']
    ordering_fields = ['name', 'selling_price', 'stock_quantity']
    def get_queryset(self):
        qs = Product.objects.select_related('category')
        if self.action in ('update', 'partial_update'):
            qs = qs.select_for_update(of=('self',))
        return qs if manager(self.request.user) else qs.filter(is_active=True)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)