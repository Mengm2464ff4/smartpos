from rest_framework.routers import SimpleRouter
from .views import SaleViewSet, RefundViewSet

router = SimpleRouter()
router.register('sales', SaleViewSet, basename='sales')
router.register('refunds', RefundViewSet, basename='refunds')
urlpatterns = router.urls