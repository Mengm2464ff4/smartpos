from rest_framework import viewsets
from apps.core.permissions import manager
from .models import Payment
from .serializers import PaymentSerializer
class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    filterset_fields = ['method', 'sale']
    def get_queryset(self):
        qs = Payment.objects.all()
        return qs if manager(self.request.user) else qs.filter(sale__cashier=self.request.user)