from django.urls import path
from .views import LoginView, RefreshView, MeView
urlpatterns = [path('auth/login/', LoginView.as_view()), path('auth/refresh/', RefreshView.as_view()), path('auth/me/', MeView.as_view())]