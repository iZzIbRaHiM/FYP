"""
Messaging API URL Configuration
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ConversationViewSet,
    MessageViewSet,
    MessageAttachmentViewSet,
    MessageNotificationViewSet
)

app_name = 'messaging'

router = DefaultRouter()
router.register(r'conversations', ConversationViewSet, basename='conversation')
router.register(r'messages', MessageViewSet, basename='message')
router.register(r'attachments', MessageAttachmentViewSet, basename='attachment')
router.register(r'notifications', MessageNotificationViewSet, basename='notification')

urlpatterns = [
    path('', include(router.urls)),
]
