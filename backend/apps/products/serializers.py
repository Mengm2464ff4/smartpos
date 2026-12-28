from rest_framework import serializers
from apps.core.permissions import manager
from .models import Category, Product

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    class Meta:
        model = Product
        fields = ('id','category','category_name','name','sku','barcode','cost_price','selling_price','stock_quantity','low_stock_threshold','image','is_active','created_at')
        read_only_fields = ('stock_quantity', 'created_at')
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        if request and not manager(request.user):
            fields.pop('cost_price', None)
        return fields