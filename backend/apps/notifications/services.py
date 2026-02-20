"""
Real-time notification service.
Handles sending notifications to users via WebSocket and database storage.
NOTE: WebSocket functionality disabled until channels package is installed.
"""
import logging
from typing import Optional, Dict, Any, List
from django.contrib.auth import get_user_model
from django.conf import settings
import os
from .models import Notification

# Optional channels support
try:
    from channels.layers import get_channel_layer
    from asgiref.sync import async_to_sync
    CHANNELS_AVAILABLE = True
except ImportError:
    CHANNELS_AVAILABLE = False
    get_channel_layer = None
    async_to_sync = None

logger = logging.getLogger(__name__)
User = get_user_model()


def _broadcasting_enabled() -> bool:
    """Control WebSocket broadcasting. Off by default; enable with settings or env.
    - settings.NOTIFICATIONS_BROADCAST_ENABLED = True to enable
    - or env BITEAI_ENABLE_WEBSOCKETS=true
    """
    if os.environ.get('BITEAI_ENABLE_WEBSOCKETS', 'false').lower() in {'1', 'true', 'yes'}:
        return True
    return getattr(settings, 'NOTIFICATIONS_BROADCAST_ENABLED', False)


class NotificationService:
    """Service for managing real-time notifications."""
    
    def __init__(self):
        # Disable broadcasting unless explicitly enabled
        if not _broadcasting_enabled():
            self.channel_layer = None
            logger.debug("WebSocket notifications disabled by configuration.")
            return
        
        if CHANNELS_AVAILABLE and get_channel_layer:
            try:
                self.channel_layer = get_channel_layer()
            except Exception as e:
                # If channel layer init fails (e.g., Redis not available), disable silently
                logger.info(f"Channel layer unavailable: {e}. Disabling WebSocket notifications.")
                self.channel_layer = None
        else:
            self.channel_layer = None
            logger.debug("Channels not available. WebSocket notifications disabled.")
    
    def send_notification(
        self,
        user_id: str,
        title: str,
        message: str,
        notification_type: str = 'system',
        priority: str = 'normal',
        action_url: str = '',
        **kwargs
    ) -> Optional[Notification]:
        """
        Send a notification to a user.
        Stores in database and broadcasts via WebSocket if user is connected.
        
        Args:
            user_id: ID of the user to notify
            title: Notification title
            message: Notification message content
            notification_type: Type of notification
            priority: Priority level
            action_url: URL to navigate when clicked
            **kwargs: Additional related object IDs
        
        Returns:
            Created Notification object or None if failed
        """
        try:
            # Create notification in database
            notification = Notification.objects.create(
                user_id=user_id,
                title=title,
                message=message,
                notification_type=notification_type,
                priority=priority,
                action_url=action_url,
                related_appointment_id=kwargs.get('related_appointment_id'),
                related_diagnosis_id=kwargs.get('related_diagnosis_id'),
                related_message_id=kwargs.get('related_message_id'),
            )
            
            logger.info(f"Created notification {notification.id} for user {user_id}")
            
            # Broadcast via WebSocket (only if enabled and layer exists)
            self._broadcast_notification(user_id, notification)
            
            # Update unread count
            self._broadcast_unread_count(user_id)
            
            return notification
            
        except Exception as e:
            logger.error(f"Error sending notification: {str(e)}", exc_info=True)
            return None
    
    def send_bulk_notifications(
        self,
        user_ids: List[str],
        title: str,
        message: str,
        **kwargs
    ) -> int:
        """
        Send the same notification to multiple users.
        
        Returns:
            Number of notifications successfully sent
        """
        count = 0
        for user_id in user_ids:
            if self.send_notification(user_id, title, message, **kwargs):
                count += 1
        
        logger.info(f"Sent bulk notification to {count}/{len(user_ids)} users")
        return count
    
    def send_appointment_notification(
        self,
        user_id: str,
        appointment_id: str,
        title: str,
        message: str,
        priority: str = 'normal'
    ):
        """Send appointment-related notification."""
        return self.send_notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type='appointment',
            priority=priority,
            action_url=f'/appointments/{appointment_id}',
            related_appointment_id=appointment_id
        )
    
    def send_diagnosis_notification(
        self,
        user_id: str,
        diagnosis_id: str,
        title: str,
        message: str,
        priority: str = 'high'
    ):
        """Send diagnosis-related notification."""
        return self.send_notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type='diagnosis',
            priority=priority,
            action_url=f'/diagnoses/{diagnosis_id}',
            related_diagnosis_id=diagnosis_id
        )
    
    def send_message_notification(
        self,
        user_id: str,
        message_id: str,
        conversation_id: str,
        sender_name: str,
        message_preview: str,
        priority: str = 'normal'
    ):
        """Send new message notification."""
        return self.send_notification(
            user_id=user_id,
            title=f'New message from {sender_name}',
            message=message_preview[:100],
            notification_type='message',
            priority=priority,
            action_url=f'/patient/messaging?conversation={conversation_id}',
            related_message_id=message_id
        )
    
    def send_reminder_notification(
        self,
        user_id: str,
        title: str,
        message: str,
        appointment_id: Optional[str] = None
    ):
        """Send reminder notification."""
        return self.send_notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type='reminder',
            priority='high',
            action_url=f'/appointments/{appointment_id}' if appointment_id else '',
            related_appointment_id=appointment_id
        )
    
    def mark_as_read(self, notification_id: str, user_id: str) -> bool:
        """
        Mark a notification as read.
        
        Args:
            notification_id: ID of the notification
            user_id: ID of the user (for security)
        
        Returns:
            True if successful, False otherwise
        """
        try:
            notification = Notification.objects.get(
                id=notification_id,
                user_id=user_id
            )
            notification.mark_as_read()
            
            # Update unread count
            self._broadcast_unread_count(user_id)
            
            return True
        except Notification.DoesNotExist:
            logger.warning(f"Notification {notification_id} not found for user {user_id}")
            return False
        except Exception as e:
            logger.error(f"Error marking notification as read: {str(e)}")
            return False
    
    def mark_all_as_read(self, user_id: str) -> bool:
        """Mark all notifications as read for a user."""
        try:
            from django.utils import timezone
            
            updated = Notification.objects.filter(
                user_id=user_id,
                is_read=False
            ).update(is_read=True, read_at=timezone.now())
            
            logger.info(f"Marked {updated} notifications as read for user {user_id}")
            
            # Update unread count
            self._broadcast_unread_count(user_id)
            
            return True
        except Exception as e:
            logger.error(f"Error marking all notifications as read: {str(e)}")
            return False
    
    def delete_notification(self, notification_id: str, user_id: str) -> bool:
        """Delete a notification."""
        try:
            notification = Notification.objects.get(
                id=notification_id,
                user_id=user_id
            )
            notification.delete()
            
            # Update unread count
            self._broadcast_unread_count(user_id)
            
            return True
        except Notification.DoesNotExist:
            return False
        except Exception as e:
            logger.error(f"Error deleting notification: {str(e)}")
            return False
    
    def get_unread_count(self, user_id: str) -> int:
        """Get unread notification count for a user."""
        try:
            return Notification.objects.filter(
                user_id=user_id,
                is_read=False
            ).count()
        except Exception as e:
            logger.error(f"Error getting unread count: {str(e)}")
            return 0
    
    # Private methods for WebSocket broadcasting
    
    def _broadcast_notification(self, user_id: str, notification: Notification):
        """Broadcast notification via WebSocket."""
        if not self.channel_layer or not CHANNELS_AVAILABLE:
            logger.debug("WebSocket broadcasting disabled (no channel layer)")
            return
        
        try:
            # Serialize notification
            notification_data = {
                'id': str(notification.id),
                'title': notification.title,
                'message': notification.message,
                'type': notification.notification_type,
                'priority': notification.priority,
                'is_read': notification.is_read,
                'action_url': notification.action_url,
                'created_at': notification.created_at.isoformat(),
            }
            
            # Send to user's channel group
            async_to_sync(self.channel_layer.group_send)(
                f'notifications_{user_id}',
                {
                    'type': 'notification_message',
                    'notification': notification_data
                }
            )
            
            logger.debug(f"Broadcast notification {notification.id} to user {user_id}")
            
        except Exception as e:
            logger.error(f"Error broadcasting notification: {str(e)}")
    
    def _broadcast_unread_count(self, user_id: str):
        """Broadcast unread count update via WebSocket."""
        if not self.channel_layer or not CHANNELS_AVAILABLE:
            return
        
        try:
            count = self.get_unread_count(user_id)
            
            async_to_sync(self.channel_layer.group_send)(
                f'notifications_{user_id}',
                {
                    'type': 'unread_count',
                    'count': count
                }
            )
            
        except Exception as e:
            logger.error(f"Error broadcasting unread count: {str(e)}")


# Singleton instance
notification_service = NotificationService()
