from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.core.permissions import IsManager, manager
from .models import Sale, Refund
from .serializers import SaleSerializer, CheckoutInput, RefundInput, RefundSerializer
from .services import checkout, refund_item
class SaleViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SaleSerializer
    filterset_fields = ['cashier', 'customer']
    def get_queryset(self):
        qs = Sale.objects.select_related('payment').prefetch_related('items__refunds')
        return qs if manager(self.request.user) else qs.filter(cashier=self.request.user)
    @action(detail=False, methods=['post'])
    def checkout(self, request):
        serializer = CheckoutInput(data=request.data)
        serializer.is_valid(raise_exception=True)
        sale, created = checkout(actor=request.user, data=serializer.validated_data)
        return Response(self.get_serializer(sale).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
    @action(detail=True, methods=['get'])
    def receipt(self, request, pk=None):
        return Response(self.get_serializer(self.get_object()).data)
    @action(detail=True, methods=['post'], permission_classes=[IsManager])
    def refund(self, request, pk=None):
        sale = self.get_object()
        serializer = RefundInput(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data
        result = refund_item(sale_id=sale.pk, item_id=v['item'], quantity=v['quantity'], reason=v['reason'], actor=request.user)
        return Response(RefundSerializer(result).data, status=status.HTTP_201_CREATED)
class RefundViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Refund.objects.all()
    serializer_class = RefundSerializer
    permission_classes = [IsManager]