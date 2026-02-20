from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FeedbackViewSet, SentimentAnalysisLogViewSet

router = DefaultRouter()
router.register(r'feedback', FeedbackViewSet, basename='feedback')
router.register(r'sentiment-logs', SentimentAnalysisLogViewSet, basename='sentiment-log')

urlpatterns = [
    path('', include(router.urls)),
]
