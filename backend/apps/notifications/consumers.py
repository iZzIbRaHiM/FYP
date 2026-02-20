"""
WebSocket consumers for real-time notifications.
Handles WebSocket connections and notification broadcasting.
"""
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

logger = logging.getLogger(__name__)
User = get_user_model()


class NotificationConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time notifications.
    Each user connects to their own notification channel.
    """
    
    async def connect(self):
        """Handle WebSocket connection."""
        try:
            # Get user from query string token
            query_string = self.scope.get('query_string', b'').decode()
            token = self._extract_token(query_string)
            
            if not token:
                logger.warning("WebSocket connection rejected: No token provided")
                await self.close()
                return
            
            # Authenticate user
            user = await self.authenticate_user(token)
            if not user:
                logger.warning("WebSocket connection rejected: Invalid token")
                await self.close()
                return
            
            # Store user in scope
            self.scope['user'] = user
            self.user_id = str(user.id)
            
            # Create unique channel group for this user
            self.room_group_name = f'notifications_{self.user_id}'
            
            # Join room group
            await self.channel_layer.group_add(
                self.room_group_name,
                self.channel_name
            )
            
            await self.accept()
            
            # Send connection success message
            await self.send(text_data=json.dumps({
                'type': 'connection_established',
                'message': 'Connected to notification service',
                'user_id': self.user_id
            }))
            
            logger.info(f"WebSocket connected: User {user.email}")
            
            # Send unread count on connection
            await self.send_unread_count()
            
        except Exception as e:
            logger.error(f"WebSocket connection error: {str(e)}", exc_info=True)
            await self.close()
    
    async def disconnect(self, close_code):
        """Handle WebSocket disconnection."""
        try:
            if hasattr(self, 'room_group_name'):
                # Leave room group
                await self.channel_layer.group_discard(
                    self.room_group_name,
                    self.channel_name
                )
                logger.info(f"WebSocket disconnected: User {self.user_id}")
        except Exception as e:
            logger.error(f"WebSocket disconnect error: {str(e)}")
    
    async def receive(self, text_data):
        """
        Receive message from WebSocket.
        Handles client commands like marking notifications as read.
        """
        try:
            data = json.loads(text_data)
            command = data.get('command')
            
            if command == 'mark_read':
                notification_id = data.get('notification_id')
                await self.mark_notification_read(notification_id)
            
            elif command == 'mark_all_read':
                await self.mark_all_notifications_read()
            
            elif command == 'ping':
                # Heartbeat/keepalive
                await self.send(text_data=json.dumps({
                    'type': 'pong',
                    'timestamp': data.get('timestamp')
                }))
            
            else:
                logger.warning(f"Unknown command: {command}")
                
        except json.JSONDecodeError as e:
            logger.error(f"Invalid JSON received: {str(e)}")
        except Exception as e:
            logger.error(f"WebSocket receive error: {str(e)}", exc_info=True)
    
    async def notification_message(self, event):
        """
        Receive notification from room group and send to WebSocket.
        This is triggered when a notification is sent to the group.
        """
        try:
            # Send notification to WebSocket
            await self.send(text_data=json.dumps({
                'type': 'notification',
                'notification': event['notification']
            }))
        except Exception as e:
            logger.error(f"Error sending notification: {str(e)}")
    
    async def unread_count(self, event):
        """Send unread notification count update."""
        try:
            await self.send(text_data=json.dumps({
                'type': 'unread_count',
                'count': event['count']
            }))
        except Exception as e:
            logger.error(f"Error sending unread count: {str(e)}")
    
    # Database operations (sync to async)
    
    @database_sync_to_async
    def authenticate_user(self, token):
        """Authenticate user from JWT token."""
        try:
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            user = User.objects.get(id=user_id)
            return user if user.is_active else None
        except (TokenError, InvalidToken, User.DoesNotExist) as e:
            logger.warning(f"Token authentication failed: {str(e)}")
            return None
    
    @database_sync_to_async
    def mark_notification_read(self, notification_id):
        """Mark a notification as read."""
        try:
            from apps.notifications.models import Notification
            notification = Notification.objects.get(
                id=notification_id,
                user_id=self.user_id
            )
            notification.mark_as_read()
            return True
        except Notification.DoesNotExist:
            logger.warning(f"Notification not found: {notification_id}")
            return False
        except Exception as e:
            logger.error(f"Error marking notification read: {str(e)}")
            return False
    
    @database_sync_to_async
    def mark_all_notifications_read(self):
        """Mark all notifications as read for this user."""
        try:
            from apps.notifications.models import Notification
            from django.utils import timezone
            
            Notification.objects.filter(
                user_id=self.user_id,
                is_read=False
            ).update(is_read=True, read_at=timezone.now())
            return True
        except Exception as e:
            logger.error(f"Error marking all notifications read: {str(e)}")
            return False
    
    @database_sync_to_async
    def get_unread_count(self):
        """Get unread notification count for this user."""
        try:
            from apps.notifications.models import Notification
            return Notification.objects.filter(
                user_id=self.user_id,
                is_read=False
            ).count()
        except Exception as e:
            logger.error(f"Error getting unread count: {str(e)}")
            return 0
    
    async def send_unread_count(self):
        """Send current unread count to client."""
        try:
            count = await self.get_unread_count()
            await self.send(text_data=json.dumps({
                'type': 'unread_count',
                'count': count
            }))
        except Exception as e:
            logger.error(f"Error sending unread count: {str(e)}")
    
    # Helper methods
    
    def _extract_token(self, query_string):
        """Extract JWT token from query string."""
        try:
            if not query_string:
                return None
            
            # Parse query string: token=xxx
            params = dict(param.split('=') for param in query_string.split('&') if '=' in param)
            return params.get('token')
        except Exception as e:
            logger.error(f"Error extracting token: {str(e)}")
            return None
