

from django.urls import path
from .views import EbookView, EbookOutlineApprovalView, EbookDetailView,EbookPreviewView,EbookDownloadView,EbookThemeListView,EbookThemeDetailView,EbookRetryView

urlpatterns = [
    path('', EbookView.as_view(), name='ebook-view'),
    path('<int:ebookId>/', EbookDetailView.as_view(), name='ebook-detail'),
    path('<int:ebookId>/outline_approval/', EbookOutlineApprovalView.as_view(), name='ebook-outline-approval'),
    path('<int:ebookId>/retry/', EbookRetryView.as_view(), name='ebook-retry'),
    path('<int:ebookId>/themes/', EbookThemeListView.as_view(), name='ebook-theme-list'),
    path('<int:ebookId>/themes/<int:themeId>/', EbookThemeDetailView.as_view(), name='ebook-theme-detail'),
    path('<int:ebookId>/preview/', EbookPreviewView.as_view(), name='ebook-preview'),
    path('<int:ebookId>/download/', EbookDownloadView.as_view(), name='ebook-download'),
]