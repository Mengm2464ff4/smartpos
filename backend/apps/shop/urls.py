from django.urls import path, include
from .views import PublicCatalogProducts, PublicProductCollections
from . import views
from django.db import transaction
from . import payment_views


urlpatterns = [

    # Public catalog
    path(
        'products/',
        views.PublicProducts.as_view()
    ),

    path(
        'categories/',
        views.PublicCategories.as_view()
    ),


    # Customer authentication
    path(
        'auth/register/',
        views.Register.as_view()
    ),

    path(
        'auth/login/',
        views.Login.as_view()
    ),

    path(
        'auth/me/',
        views.Me.as_view()
    ),

    path(
        'auth/logout/',
        views.Logout.as_view()
    ),


    # Customer orders
    path(
        'orders/',
        views.CustomerOrders.as_view()
    ),

    path(
        'orders/<int:pk>/cancel/',
        views.Cancel.as_view()
    ),


    # Staff order management
    path(
        'staff/orders/',
        views.StaffOrders.as_view()
    ),

    path(
        'staff/orders/<int:pk>/status/',
        views.StaffStatus.as_view()
    ),
    
    path(
    'products/<int:pk>/',
    views.PublicProductDetail.as_view()
    ),
      
          # Customer KHQR payment
    path(
        'orders/<int:pk>/payment/',
        payment_views.CustomerPaymentStatus.as_view(),
        name='customer-payment-status'
    ),

    path(
        'orders/<int:pk>/payment/initiate/',
        transaction.non_atomic_requests(
            payment_views.CustomerPaymentInitiate.as_view()
        ),
        name='customer-payment-initiate'
    ),

    path(
        'orders/<int:pk>/payment/verify/',
        transaction.non_atomic_requests(
            payment_views.CustomerPaymentVerify.as_view()
        ),
        name='customer-payment-verify'
    ),
    
    path('', include('apps.storefront.urls')),
 
   path(
    'product-collections/',
    PublicProductCollections.as_view(),
    name='product-collections'
),
   
   path(
    'catalog/',
    PublicCatalogProducts.as_view(),
    name='public-catalog'
),

]