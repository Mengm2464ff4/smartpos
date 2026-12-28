from django.contrib import admin
from django.http import HttpResponseRedirect

from .models import (
    Category,
    Product,
    FashionStyle,
    Brand,
    ProductImage,
)


# ==========================================
# Category Management
# ==========================================
@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')
    search_fields = ('name',)
    ordering = ('name',)


# ==========================================
# Brand Management
# ==========================================
@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'created_at')
    search_fields = ('name',)
    list_filter = ('is_active',)


# ==========================================
# Fashion Style Management
# ==========================================
@admin.register(FashionStyle)
class FashionStyleAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'brand')
    search_fields = ('name', 'code', 'brand__name')
    list_filter = ('brand',)


# ==========================================
# Product Image Gallery
# ==========================================
class ProductImageInline(admin.TabularInline):
    model = ProductImage
    fields = ('image', 'alt_text', 'display_order')
    ordering = ('display_order', 'id')
    extra = 1


# ==========================================
# Active Product Filter
# ==========================================
class ActiveProductFilter(admin.SimpleListFilter):
    title = 'Product status'
    parameter_name = 'status'

    def lookups(self, request, model_admin):
        return (
            ('active', 'Active'),
            ('inactive', 'Inactive'),
            ('all', 'All products'),
        )

    def queryset(self, request, queryset):
        if self.value() == 'all':
            return queryset

        if self.value() == 'inactive':
            return queryset.filter(is_active=False)

        return queryset.filter(is_active=True)

    def choices(self, changelist):
        choices = super().choices(changelist)

        # Remove Django's duplicate default "All" option
        next(choices, None)

        yield from choices


# ==========================================
# Product Management
# ==========================================
@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    inlines = [ProductImageInline]

    list_display = (
        'id',
        'name',
        'category',
        'sku',
        'color',
        'size',
        'selling_price',
        'stock_quantity',
        'is_active',
    )

    list_filter = (
        ActiveProductFilter,
        'category',
        'style',
        'color',
        'size',
    )

    search_fields = (
        'name',
        'sku',
        'barcode',
        'style__name',
        'color',
        'size',
    )

    list_select_related = (
        'category',
        'style',
        'style__brand',
    )

    readonly_fields = (
        'stock_quantity',
    )

    ordering = ('name', 'color', 'size')

    list_per_page = 25

    list_display_links = ('id', 'name')

    # Show active products by default
    def changelist_view(self, request, extra_context=None):
        if 'status' not in request.GET:
            params = request.GET.copy()
            params['status'] = 'active'

            return HttpResponseRedirect(
                f'{request.path}?{params.urlencode()}'
            )

        return super().changelist_view(
            request,
            extra_context=extra_context,
        )

    # Prevent permanent product deletion
    def has_delete_permission(self, request, obj=None):
        return False

    # Protect inventory stock quantities
    def save_model(self, request, obj, form, change):
        if change:
            fields = [
                name for name in form.changed_data
                if name != 'stock_quantity'
            ]

            if fields:
                obj.save(update_fields=fields)
        else:
            super().save_model(
                request, obj, form, change
            )