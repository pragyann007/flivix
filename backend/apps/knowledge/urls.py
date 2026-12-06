from django.urls import path
from .views import KnowledgeAPIView

urlpatterns = [
    path("",KnowledgeAPIView.as_view(),name="knowledge-view")
    
]