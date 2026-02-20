"""
Views for notifications app.
"""
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q
import logging

from .models import Notification
from .serializers import (
    NotificationSerializer,
    NotificationUpdateSerializer,
    NotificationCreateSerializer,
)
from .services import notification_service

logger = logging.getLogger(__name__)


class NotificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing user notifications.
    
    Provides CRUD operations and additional actions for notifications.
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action."""
        if self.action == 'update' or self.action == 'partial_update':
            return NotificationUpdateSerializer
        elif self.action == 'create':
            return NotificationCreateSerializer
        return NotificationSerializer
    
    def get_queryset(self):
        """Return notifications for the current user."""
        user = self.request.user
        queryset = Notification.objects.filter(user=user)
        
        # Filter by read status
        is_read = self.request.query_params.get('is_read', None)
        if is_read is not None:
            is_read_bool = is_read.lower() in ['true', '1', 'yes']
            queryset = queryset.filter(is_read=is_read_bool)
        
        # Filter by notification type
        notification_type = self.request.query_params.get('type', None)
        if notification_type:
            queryset = queryset.filter(notification_type=notification_type)
        
        # Filter by priority
        priority = self.request.query_params.get('priority', None)
        if priority:
            queryset = queryset.filter(priority=priority)
        
        return queryset.select_related('user')
    
    def create(self, request, *args, **kwargs):
        """Create a new notification (admin/system use)."""
        # Only allow admins to create notifications manually
        if not request.user.is_staff:
            return Response(
                {'error': 'Only administrators can create notifications.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().create(request, *args, **kwargs)
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark a specific notification as read."""
        notification = self.get_object()
        
        # Use notification service to mark as read (broadcasts via WebSocket)
        success = notification_service.mark_as_read(
            str(notification.id),
            str(request.user.id)
        )
        
        if success:
            # Refresh from database
            notification.refresh_from_db()
            serializer = self.get_serializer(notification)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Failed to mark notification as read'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=True, methods=['post'])
    def mark_unread(self, request, pk=None):
        """Mark a specific notification as unread."""
        notification = self.get_object()
        notification.mark_as_unread()
        serializer = self.get_serializer(notification)
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Mark all notifications as read for the current user."""
        # Use notification service to mark all as read (broadcasts via WebSocket)
        success = notification_service.mark_all_as_read(str(request.user.id))
        
        if success:
            count = Notification.objects.filter(
                user=request.user,
                is_read=True
            ).count()
            
            return Response({
                'message': 'All notifications marked as read.',
                'count': count
            })
        else:
            return Response(
                {'error': 'Failed to mark notifications as read'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['post'])
    def delete_all_read(self, request):
        """Delete all read notifications for the current user."""
        deleted_count, _ = Notification.objects.filter(
            user=request.user,
            is_read=True
        ).delete()
        
        return Response({
            'message': f'{deleted_count} read notifications deleted.',
            'count': deleted_count
        })
    
    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        """Get count of unread notifications."""
        count = Notification.objects.filter(
            user=request.user,
            is_read=False
        ).count()
        
        return Response({'count': count})
    
    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recent notifications (last 20)."""
        notifications = Notification.objects.filter(
            user=request.user
        )[:20]
        
        serializer = self.get_serializer(notifications, many=True)
        return Response(serializer.data)
