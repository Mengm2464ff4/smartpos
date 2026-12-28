from django.urls import path
from .views import sales_report, inventory_report
urlpatterns = [path('reports/sales/', sales_report), path('reports/inventory/', inventory_report)]