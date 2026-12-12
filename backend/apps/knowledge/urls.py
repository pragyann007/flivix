from django.urls import path
from .views import (
    DigitalPersonaAPIView,
    KnowledgeSourceDetailAPIView,
    KnowledgeSourceListAPIView,
)

urlpatterns = [
    path("", KnowledgeSourceListAPIView.as_view(), name="knowledge-view"),
    path("<int:pk>/", KnowledgeSourceDetailAPIView.as_view(), name="knowledge-detail-view"),
    path("persona/", DigitalPersonaAPIView.as_view(), name="digital-persona-view"),
]