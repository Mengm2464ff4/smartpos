from rest_framework import serializers
from .models import StockMovement
class MovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockMovement
        fields = '__all__'
        read_only_fields = tuple(f.name for f in StockMovement._meta.fields)
class AdjustmentSerializer(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=1000000)
    kind = serializers.ChoiceField(choices=['IN', 'OUT'])
    note = serializers.CharField(max_length=250, required=False, allow_blank=True)