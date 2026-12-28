from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import views


router = DefaultRouter()

router.register(
    'banners',
    views.HeroBannerViewSet,
    basename='staff-banners'
)

router.register(
    'collections',
    views.FashionCollectionViewSet,
    basename='staff-collections'
)


urlpatterns = [
    path(
        'banners/',
        views.PublicHeroBanners.as_view()
    ),

    path(
        'collections/',
        views.PublicFashionCollections.as_view()
    ),

    path('staff/', include(router.urls)),
]