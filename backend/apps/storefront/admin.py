from django.contrib import admin
from .models import HeroBanner, FashionCollection, PromotionBanner


@admin.register(HeroBanner)
class HeroBannerAdmin(admin.ModelAdmin):

    list_display = (
        'title',
        'category',
        'palette',
        'display_order',
        'is_active'
    )

    list_editable = (
        'display_order',
        'is_active'
    )

    list_filter = ('is_active', 'category')

    search_fields = ('title', 'subtitle', 'tag')

    readonly_fields = ('created_at',)


@admin.register(FashionCollection)
class FashionCollectionAdmin(admin.ModelAdmin):

    list_display = (
        'name',
        'category',
        'display_order',
        'is_active'
    )

    list_editable = (
        'display_order',
        'is_active'
    )

    list_filter = ('is_active', 'category')

    search_fields = ('name', 'label')

    readonly_fields = ('created_at',)
    
@admin.register(PromotionBanner)
class PromotionBannerAdmin(admin.ModelAdmin):

    list_display = (
        'title',
        'button_text',
        'is_active',
        'created_at'
    )

    search_fields = ('title',)

    list_filter = ('is_active',)