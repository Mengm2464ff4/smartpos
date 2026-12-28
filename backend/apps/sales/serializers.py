from decimal import Decimal
from rest_framework import serializers
from apps.core.permissions import manager
from apps.payments.models import Payment
from apps.payments.serializers import PaymentSerializer
from .models import Sale, SaleItem, Refund
class CheckoutLine(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=10000)
class CheckoutInput(serializers.Serializer):
    checkout_key = serializers.UUIDField()
    customer = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    items = CheckoutLine(many=True, allow_empty=False, max_length=100)
    discount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('0'), default=Decimal('0.00'))
    method = serializers.ChoiceField(choices=Payment.Method.choices)
    received = serializers.DecimalField(max_digits=18, decimal_places=2, min_value=Decimal('0'))
    def validate_items(self, items):
        if len({x['product'] for x in items}) != len(items):
            raise serializers.ValidationError('Each product may appear only once')
        return items
class RefundInput(serializers.Serializer):
    item = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=10000)
    reason = serializers.CharField(max_length=250)
class RefundSerializer(serializers.ModelSerializer):
    class Meta:
        model = Refund
        fields = ('id','item','quantity','amount','reason','approved_by','created_at')
class SaleItemSerializer(serializers.ModelSerializer):
    refunds = RefundSerializer(many=True, read_only=True)
    class Meta:
        model = SaleItem
        fields = ('id','product','product_name','quantity','unit_price','unit_cost','net_total','refunds')
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        if request and not manager(request.user):
            fields.pop('unit_cost', None)
        return fields
class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)
    receipt_number = serializers.SerializerMethodField()
    class Meta:
        model = Sale
        fields = ('id','receipt_number','cashier','customer','checkout_key','subtotal','discount','total','created_at','items','payment')
    def get_receipt_number(self, obj):
        return f'POS-{obj.pk:08d}'