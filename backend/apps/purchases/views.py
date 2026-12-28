from rest_framework import viewsets, status
from rest_framework.response import Response
from apps.core.permissions import IsManager
from .models import Purchase
from .serializers import PurchaseInput, PurchaseSerializer
from .services import receive_purchase
class PurchaseViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Purchase.objects.prefetch_related('items')
    serializer_class = PurchaseSerializer
    permission_classes = [IsManager]
    filterset_fields = ['supplier']
    def create(self, request):
        serializer = PurchaseInput(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data
        purchase = receive_purchase(supplier_id=v['supplier'], items=v['items'], actor=request.user)
        return Response(PurchaseSerializer(purchase).data, status=status.HTTP_201_CREATED)