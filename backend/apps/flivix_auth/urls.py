from django.urls import path
from .views import AuthSyncView, MeView

urlpatterns = [
    path("sync/", AuthSyncView.as_view(), name="auth-sync"),
    path("me/", MeView.as_view(), name="auth-me"),
]
