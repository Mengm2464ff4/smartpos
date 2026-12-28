from django.contrib import admin

from .models import (
    ShopAccount,
    Order,
    OrderItem,
    WishlistItem,
    ProductReview,
    SavedAddress,
    Coupon,
    OnlinePayment
)


class ReadOnlyAdmin(admin.ModelAdmin):

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ShopAccount)
class ShopAccountAdmin(ReadOnlyAdmin):

    list_display = (
        'id',
        'name',
        'email',
        'is_active',
        'created_at',
    )

    fields = (
        'name',
        'email',
        'is_active',
        'customer',
        'created_at',
    )

    search_fields = (
        'name',
        'email',
    )


@admin.register(Order)
class OrderAdmin(ReadOnlyAdmin):

    list_display = (
        'id',
        'name',
        'fulfillment',
        'status',
        'total',
        'created_at',
    )

    list_filter = (
        'status',
        'fulfillment',
        'created_at',
    )

    search_fields = (
        'name',
        'phone',
    )


@admin.register(OrderItem)
class OrderItemAdmin(ReadOnlyAdmin):

    list_display = (
        'id',
        'order',
        'product_name',
        'quantity',
        'unit_price',
        'total',
    )
    
@admin.register(WishlistItem)
class WishlistItemAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'account',
        'product',
        'created_at'
    )

    search_fields = (
        'account__name',
        'account__email',
        'product__name',
        'product__sku'
    )

    list_filter = (
        'created_at',
        'product__category'
    )

    readonly_fields = (
        'account',
        'product',
        'created_at'
    )

    def has_add_permission(self, request):
        return False
    
@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'product',
        'account',
        'rating',
        'is_visible',
        'created_at'
    )

    list_filter = (
        'rating',
        'is_visible',
        'created_at'
    )

    search_fields = (
        'product__name',
        'product__sku',
        'account__name',
        'account__email',
        'title',
        'comment'
    )

    list_editable = (
        'is_visible',
    )

    readonly_fields = (
        'account',
        'product',
        'rating',
        'title',
        'comment',
        'created_at',
        'updated_at'
    )

    ordering = (
        '-created_at',
    )

    list_per_page = 25


    def has_add_permission(self, request):

        return False
    
@admin.register(SavedAddress)
class SavedAddressAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'account',
        'label',
        'is_default',
        'created_at'
    )

    list_filter = (
        'label',
        'is_default'
    )

    search_fields = (
        'account__name',
        'account__email'
    )

    readonly_fields = (
        'account',
        'label',
        'name',
        'phone',
        'address',
        'is_default',
        'created_at',
        'updated_at'
    )


    def has_add_permission(self, request):

        return False


    def has_delete_permission(self, request, obj=None):

        return False
    
@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):

    list_display = (
        'code',
        'discount_type',
        'discount_value',
        'minimum_purchase',
        'usage_limit',
        'starts_at',
        'expires_at',
        'is_active'
    )


    list_filter = (
        'discount_type',
        'is_active',
        'starts_at',
        'expires_at'
    )


    search_fields = (
        'code',
        'description'
    )


    readonly_fields = (
        'created_at',
    )


    ordering = (
        '-created_at',
    )


    list_per_page = 20
    
@admin.register(OnlinePayment)
class OnlinePaymentAdmin(admin.ModelAdmin):

    list_display = (

        'transaction_id',

        'order',

        'provider',

        'amount',

        'currency',

        'status',

        'environment',

        'created_at'

    )


    list_filter = (

        'status',

        'provider',

        'environment',

        'created_at'

    )


    search_fields = (

        'transaction_id',

        'provider_reference',

        'order__name'

    )


    def has_add_permission(self, request):

        return False


    def has_change_permission(self, request, obj=None):

        return False


    def has_delete_permission(self, request, obj=None):

        return False