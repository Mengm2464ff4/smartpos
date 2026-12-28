from rest_framework.routers import SimpleRouter
from .views import SupplierViewSet

router = SimpleRouter()
router.register('suppliers', SupplierViewSet, basename='suppliers')
urlpatterns = router.urls
