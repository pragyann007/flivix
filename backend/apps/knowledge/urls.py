from django.urls import path
from .views import KnowledgeSourceListAPIView

urlpatterns = [
    path("",KnowledgeSourceListAPIView.as_view(),name="knowledge-view")
    
]