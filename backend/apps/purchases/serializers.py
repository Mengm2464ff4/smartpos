from decimal import Decimal
from rest_framework import serializers
from .models import Purchase, PurchaseItem
class PurchaseLineInput(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=10000)
    unit_cost = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('0'))
class PurchaseInput(serializers.Serializer):
    supplier = serializers.IntegerField(min_value=1)
    items = PurchaseLineInput(many=True, allow_empty=False, max_length=100)
    def validate_items(self, items):
        if len({x['product'] for x in items}) != len(items):
            raise serializers.ValidationError('Each product may appear only once')
        return items
class PurchaseItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PurchaseItem
        fields = ('id','product','quantity','unit_cost')
class PurchaseSerializer(serializers.ModelSerializer):
    items = PurchaseItemSerializer(many=True, read_only=True)
    class Meta:
        model = Purchase
        fields = ('id','supplier','created_by','total','created_at','items')