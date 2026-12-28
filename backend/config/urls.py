from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from apps.core.views import home
from apps.shop.views import ValidateCoupon
from apps.storefront.views import PublicPromotionBanners

from apps.shop.views import (
    PublicBestSellers,
    SendOTP,
    VerifyOTP,
    ForgotPassword,
    ResetPassword,
    ChangePassword,
    WishlistView,
    WishlistRemove,
    PublicProductReviews,
    CustomerProductReview,
    CustomerOrderDetail,
    StaffOrders,
    StaffStatus,
    StaffOrderSummary,
    StaffOrderDetail,
    CustomerAddresses,
    CustomerAddressDetail,
    SetDefaultAddress,
)


urlpatterns = [

    # Homepage
    path("", home, name="home"),

    # Django Admin
    path("admin/", admin.site.urls),


    # ==========================================
    # Shop promotions and best sellers
    # ==========================================

    path(
        'api/v1/shop/promotions/',
        PublicPromotionBanners.as_view()
    ),

    path(
        'api/v1/shop/best-sellers/',
        PublicBestSellers.as_view()
    ),


    # ==========================================
    # Customer authentication
    # ==========================================

    path(
        'api/v1/shop/auth/send-otp/',
        SendOTP.as_view()
    ),

    path(
        'api/v1/shop/auth/verify-email/',
        VerifyOTP.as_view()
    ),

    path(
        'api/v1/shop/auth/resend-otp/',
        SendOTP.as_view()
    ),

    path(
        'api/v1/shop/auth/forgot-password/',
        ForgotPassword.as_view()
    ),

    path(
        'api/v1/shop/auth/reset-password/',
        ResetPassword.as_view()
    ),

    path(
        'api/v1/shop/auth/change-password/',
        ChangePassword.as_view()
    ),

     
     # Customer saved addresses

    path(
    'api/v1/shop/addresses/',
    CustomerAddresses.as_view(),
    name='customer-addresses'
    ),

    path(
    'api/v1/shop/addresses/<int:pk>/',
    CustomerAddressDetail.as_view(),
    name='customer-address-detail'
    ),

    path(
    'api/v1/shop/addresses/<int:pk>/default/',
    SetDefaultAddress.as_view(),
    name='customer-default-address'
    ),
    
     path(
    'api/v1/shop/coupons/validate/',
    ValidateCoupon.as_view(),
    name='validate-coupon'
    ),
    # ==========================================
    # Customer wishlist
    # ==========================================

    path(
        'api/v1/shop/wishlist/',
        WishlistView.as_view(),
        name='shop-wishlist'
    ),

    path(
        'api/v1/shop/wishlist/<int:product_id>/',
        WishlistRemove.as_view(),
        name='shop-wishlist-remove'
    ),


    # ==========================================
    # Product reviews and ratings
    # ==========================================

    path(
        'api/v1/shop/products/<int:product_id>/reviews/',
        PublicProductReviews.as_view(),
        name='public-product-reviews'
    ),

    path(
        'api/v1/shop/products/<int:product_id>/my-review/',
        CustomerProductReview.as_view(),
        name='customer-product-review'
    ),


    # ==========================================
    # Customer order tracking
    # ==========================================

    path(
        'api/v1/shop/orders/<int:pk>/',
        CustomerOrderDetail.as_view(),
        name='customer-order-detail'
    ),


    # ==========================================
    # Staff online order management
    # ==========================================

    path(
        'api/v1/shop/staff/orders/',
        StaffOrders.as_view(),
        name='staff-online-orders'
    ),

    path(
        'api/v1/shop/staff/orders/summary/',
        StaffOrderSummary.as_view(),
        name='staff-order-summary'
    ),

    path(
        'api/v1/shop/staff/orders/<int:pk>/',
        StaffOrderDetail.as_view(),
        name='staff-order-detail'
    ),

    path(
        'api/v1/shop/staff/orders/<int:pk>/status/',
        StaffStatus.as_view(),
        name='staff-order-status'
    ),


    # ==========================================
    # SmartPOS Core APIs
    # ==========================================

    path("api/v1/", include("apps.core.urls")),

    path("api/v1/", include("apps.accounts.urls")),

    path("api/v1/", include("apps.dashboard.urls")),

    path("api/v1/", include("apps.products.urls")),

    path("api/v1/", include("apps.inventory.urls")),

    path("api/v1/", include("apps.suppliers.urls")),

    path("api/v1/", include("apps.purchases.urls")),

    path("api/v1/", include("apps.customers.urls")),

    path("api/v1/", include("apps.sales.urls")),

    path("api/v1/", include("apps.payments.urls")),

    path("api/v1/", include("apps.reports.urls")),


    # ==========================================
    # Existing shop APIs
    # ==========================================

    path(
        "api/v1/shop/",
        include("apps.shop.urls")
    ),

]


# Development media files
if settings.DEBUG:

    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )