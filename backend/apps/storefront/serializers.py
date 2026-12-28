from rest_framework import serializers
from .models import HeroBanner, FashionCollection, PromotionBanner


class StorefrontSerializer(serializers.ModelSerializer):

    path = serializers.SerializerMethodField()

    def get_path(self, obj):
        if obj.category_id:
            return f'/shop?category={obj.category_id}'

        return '/shop'


class HeroBannerSerializer(StorefrontSerializer):

    background = serializers.SerializerMethodField()

    class Meta:
        model = HeroBanner

        fields = (
            'id',
            'tag',
            'title',
            'subtitle',
            'description',
            'image',
            'button',
            'category',
            'path',
            'palette',
            'background',
            'display_order',
            'is_active'
        )

    def get_background(self, obj):
        colors = {
            'BEIGE': 'bg-[#e8dfd3]',
            'STONE': 'bg-[#e5e1dc]',
            'CREAM': 'bg-[#faf9f6]'
        }

        return colors.get(obj.palette, colors['BEIGE'])


class FashionCollectionSerializer(StorefrontSerializer):

    class Meta:
        model = FashionCollection

        fields = (
            'id',
            'name',
            'label',
            'description',
            'image',
            'category',
            'path',
            'display_order',
            'is_active'
        )
        
from .models import PromotionBanner


class PromotionBannerSerializer(serializers.ModelSerializer):

    class Meta:
        model = PromotionBanner

        fields = (
            'id',
            'title',
            'description',
            'image',
            'button_text',
            'path'
        )  
        
