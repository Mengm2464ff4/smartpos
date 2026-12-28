from rest_framework import viewsets, mixins
from apps.core.permissions import IsManager
from .models import Supplier
from .serializers import SupplierSerializer
class SupplierViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    queryset = Supplier.objects.order_by('name', 'id')
    serializer_class = SupplierSerializer
    permission_classes = [IsManager]
    search_fields = ['name', 'phone']
