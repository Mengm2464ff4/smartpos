from rest_framework import generics, viewsets
from rest_framework.permissions import AllowAny

from apps.core.permissions import IsManager

from .models import HeroBanner, FashionCollection, PromotionBanner

from .serializers import (
    HeroBannerSerializer,
    FashionCollectionSerializer,
    PromotionBannerSerializer
)


# Public customer APIs

class PublicHeroBanners(generics.ListAPIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None

    serializer_class = HeroBannerSerializer

    queryset = HeroBanner.objects.filter(
        is_active=True
    ).select_related('category')


class PublicFashionCollections(generics.ListAPIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None

    serializer_class = FashionCollectionSerializer

    queryset = FashionCollection.objects.filter(
        is_active=True
    ).select_related('category')


# Admin and manager APIs

class HeroBannerViewSet(viewsets.ModelViewSet):

    permission_classes = [IsManager]

    serializer_class = HeroBannerSerializer

    queryset = HeroBanner.objects.all().select_related(
        'category'
    )

    search_fields = ['title', 'subtitle']

    filterset_fields = ['is_active', 'category']


class FashionCollectionViewSet(viewsets.ModelViewSet):

    permission_classes = [IsManager]

    serializer_class = FashionCollectionSerializer

    queryset = FashionCollection.objects.all().select_related(
        'category'
    )

    search_fields = ['name', 'label']

    filterset_fields = ['is_active', 'category']
    
    
class PublicPromotionBanners(generics.ListAPIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    serializer_class = PromotionBannerSerializer

    pagination_class = None

    filter_backends = []

    queryset = PromotionBanner.objects.filter(
        is_active=True
    ).order_by('-created_at', '-id')[:1]