from rest_framework import viewsets, mixins
from apps.core.permissions import ManagerWrite
from .models import Customer
from .serializers import CustomerSerializer
class CustomerViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    queryset = Customer.objects.order_by('name', 'id')
    serializer_class = CustomerSerializer
    permission_classes = [ManagerWrite]
    search_fields = ['name', 'phone']