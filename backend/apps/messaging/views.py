"""
Messaging API Views
Handles secure patient-dentist communication
"""
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Max, Count
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.parsers import MultiPartParser, FormParser
from django.db.models.signals import post_save
from django.dispatch import receiver
import re
import logging
from urllib.parse import urlparse

from .models import Conversation, Message, MessageAttachment, MessageNotification, TypingIndicator
from .serializers import (
    ConversationSerializer,
    ConversationListSerializer,
    MessageSerializer,
    MessageCreateSerializer,
    MessageAttachmentSerializer,
    MessageNotificationSerializer
)

logger = logging.getLogger(__name__)


class ConversationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing conversations between patients and dentists.
    
    Endpoints:
    - GET /conversations/ - List all conversations for current user
    - POST /conversations/ - Create new conversation
    - GET /conversations/{id}/ - Get conversation details
    - PUT /conversations/{id}/ - Update conversation
    - DELETE /conversations/{id}/ - Delete conversation
    - POST /conversations/{id}/archive/ - Archive conversation
    - POST /conversations/{id}/unarchive/ - Unarchive conversation
    - GET /conversations/{id}/typing/ - Get typing indicators
    - POST /conversations/{id}/typing/ - Set typing status
    """
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['subject', 'participants__username', 'participants__email']
    ordering_fields = ['created_at', 'updated_at', 'last_message_at']
    ordering = ['-last_message_at']

    def get_queryset(self):
        """
        Return conversations where user is a participant.
        Annotate with unread count and last message details.
        """
        user = self.request.user
        queryset = Conversation.objects.filter(
            participants=user
        ).prefetch_related(
            'participants',
            'messages'
        ).annotate(
            unread_count=Count(
                'messages',
                filter=Q(messages__is_read=False) & ~Q(messages__sender=user)
            )
        ).distinct()

        # Filter by archived status
        archived = self.request.query_params.get('archived', None)
        if archived is not None:
            queryset = queryset.filter(is_archived=(archived.lower() == 'true'))
        
        return queryset

    def get_serializer_class(self):
        """Use different serializer for list view"""
        if self.action == 'list':
            return ConversationListSerializer
        return ConversationSerializer

    def perform_create(self, serializer):
        """Add creator as participant"""
        conversation = serializer.save()
        conversation.participants.add(self.request.user)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        """Archive a conversation (participants only)"""
        # Resolve without queryset filter to allow explicit 403
        from django.shortcuts import get_object_or_404 as _get
        conversation = _get(Conversation, pk=pk)
        if not conversation.participants.filter(id=request.user.id).exists():
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        conversation.is_archived = True
        conversation.save(update_fields=['is_archived'])
        return Response({'status': 'conversation archived'})

    @action(detail=True, methods=['post'])
    def unarchive(self, request, pk=None):
        """Unarchive a conversation (participants only)"""
        from django.shortcuts import get_object_or_404 as _get
        conversation = _get(Conversation, pk=pk)
        if not conversation.participants.filter(id=request.user.id).exists():
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        conversation.is_archived = False
        conversation.save(update_fields=['is_archived'])
        return Response({'status': 'conversation unarchived'})

    @action(detail=True, methods=['get', 'post'])
    def typing(self, request, pk=None):
        """Get or set typing indicator status"""
        conversation = self.get_object()
        
        if request.method == 'GET':
            # Return users who are currently typing (within last 3 seconds)
            threshold = timezone.now() - timezone.timedelta(seconds=3)
            typing_users = TypingIndicator.objects.filter(
                conversation=conversation,
                is_typing=True,
                last_typed_at__gte=threshold
            ).exclude(user=request.user).select_related('user')
            
            return Response({
                'typing_users': [
                    {
                        'id': ti.user.id,
                        'name': ti.user.get_full_name(),
                    }
                    for ti in typing_users
                ]
            })
        else:
            # Set typing status
            is_typing = request.data.get('is_typing', False)
            indicator, created = TypingIndicator.objects.update_or_create(
                conversation=conversation,
                user=request.user,
                defaults={'is_typing': is_typing}
            )
            return Response({'status': 'typing status updated'})

    @action(detail=True, methods=['post'])
    def add_participant(self, request, pk=None):
        """Add a participant to the conversation (only existing participants)"""
        from django.shortcuts import get_object_or_404 as _get
        conversation = _get(Conversation, pk=pk)
        if not conversation.participants.filter(id=request.user.id).exists():
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        user_id = request.data.get('user_id')
        
        if not user_id:
            return Response(
                {'error': 'user_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        try:
            user = User.objects.get(id=user_id)
            conversation.participants.add(user)
            return Response({'status': 'participant added'})
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Get all messages in a conversation"""
        conversation = self.get_object()
        messages = conversation.messages.all().order_by('created_at')
        
        # Mark messages as read and delivered
        unread_messages = messages.filter(
            is_read=False
        ).exclude(sender=request.user)
        now = timezone.now()
        unread_messages.update(is_read=True, read_at=now, delivered_at=now)
        
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)


def extract_link_preview(content):
    """
    Extract first URL from content and return basic preview data.
    In production, use a service like linkpreview.net or embedly.
    """
    url_pattern = re.compile(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+')
    urls = url_pattern.findall(content)
    
    if urls:
        url = urls[0]
        parsed = urlparse(url)
        # Basic preview - in production, fetch og:tags from URL
        return {
            'url': url,
            'title': parsed.netloc,
            'description': 'Link preview',
            'image': None
        }
    return None


class MessageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing messages within conversations.
    
    Endpoints:
    - GET /messages/ - List recent messages
    - POST /messages/ - Send new message
    - GET /messages/{id}/ - Get message details
    - PUT /messages/{id}/ - Update message (edit)
    - DELETE /messages/{id}/ - Delete message
    - POST /messages/{id}/mark_read/ - Mark message as read
    - GET /messages/unread/ - Get unread messages count
    """
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        """
        Return messages from conversations where user is a participant.
        """
        user = self.request.user
        queryset = Message.objects.filter(
            conversation__participants=user
        ).select_related(
            'conversation',
            'sender'
        ).prefetch_related(
            'attachments'
        )

        # Filter by conversation
        conversation_id = self.request.query_params.get('conversation', None)
        if conversation_id:
            queryset = queryset.filter(conversation_id=conversation_id)

        # Filter by unread
        unread = self.request.query_params.get('unread', None)
        if unread is not None and unread.lower() == 'true':
            queryset = queryset.filter(is_read=False).exclude(sender=user)

        return queryset

    def get_serializer_class(self):
        """Use different serializer for create"""
        if self.action == 'create':
            return MessageCreateSerializer
        return MessageSerializer

    def create(self, request, *args, **kwargs):
        """
        Create message and return full message details.
        Supports optional file attachments via multipart form-data under key 'attachments'.
        Enforces that sender is a participant of the conversation.
        Extracts link previews from content.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        conversation = serializer.validated_data.get('conversation')
        if not conversation.participants.filter(id=request.user.id).exists():
            return Response({'error': 'You are not a participant of this conversation.'}, status=status.HTTP_403_FORBIDDEN)
        
        # Validate content not empty
        content = serializer.validated_data.get('content', '')
        if not str(content).strip():
            return Response({'error': 'Message content cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Extract link preview
        link_preview = extract_link_preview(content)
        
        # Create the message
        message = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            content=content,
            delivered_at=timezone.now(),
            has_link=bool(link_preview),
            link_preview_url=link_preview['url'] if link_preview else None,
            link_preview_title=link_preview['title'] if link_preview else None,
            link_preview_description=link_preview['description'] if link_preview else None,
            link_preview_image=link_preview['image'] if link_preview else None,
        )
        
        # Handle attachments if provided
        files = request.FILES.getlist('attachments') or request.FILES.getlist('files')
        for f in files:
            attachment = MessageAttachment(
                message=message,
                file=f,
                uploaded_by=request.user
            )
            try:
                attachment.full_clean()
                attachment.save()
            except Exception:
                continue
        
        # Update conversation last message timestamp
        message.conversation.last_message_at = message.created_at
        message.conversation.save(update_fields=['last_message_at'])
        
        # Clear typing indicator for sender
        TypingIndicator.objects.filter(
            conversation=conversation,
            user=request.user
        ).update(is_typing=False)
        
        # Audit log
        try:
            from apps.audit.models import log_user_action
            log_user_action(
                user=request.user,
                action='MESSAGE_CREATE',
                resource='Message',
                resource_id=str(message.id),
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT'),
                status='success',
                details=f"Message created in conversation {message.conversation_id}"
            )
        except Exception:
            pass
        
        # Return full message details
        response_serializer = MessageSerializer(message)
        headers = self.get_success_headers(response_serializer.data)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        """Only sender can edit their own message."""
        message = self.get_object()
        if message.sender != request.user:
            return Response({'error': 'You can only edit your own messages.'}, status=status.HTTP_403_FORBIDDEN)
        # Only allow content update
        content = request.data.get('content', '')
        if not str(content).strip():
            return Response({'error': 'Message content cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)
        message.content = content
        message.save(update_fields=['content', 'updated_at'])
        return Response(MessageSerializer(message).data)

    def destroy(self, request, *args, **kwargs):
        """Only sender can delete their own message."""
        message = self.get_object()
        if message.sender != request.user:
            return Response({'error': 'You can only delete your own messages.'}, status=status.HTTP_403_FORBIDDEN)
        message.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark a message as read"""
        message = self.get_object()
        if message.sender != request.user:
            now = timezone.now()
            message.is_read = True
            message.read_at = now
            if not message.delivered_at:
                message.delivered_at = now
            message.save(update_fields=['is_read', 'read_at', 'delivered_at'])
            
            # Mark notification as read
            MessageNotification.objects.filter(
                message=message,
                user=request.user
            ).update(is_read=True, read_at=now)
        
        return Response({'status': 'message marked as read'})

    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        """Get count of unread messages"""
        count = Message.objects.filter(
            conversation__participants=request.user,
            is_read=False
        ).exclude(sender=request.user).count()
        
        return Response({'unread_count': count})


class MessageAttachmentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for viewing message attachments.
    
    Attachments are created when messages are sent.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MessageAttachmentSerializer

    def get_queryset(self):
        """Return attachments from user's conversations"""
        user = self.request.user
        return MessageAttachment.objects.filter(
            message__conversation__participants=user
        ).select_related('message')


class MessageNotificationViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for managing message notifications.
    
    Endpoints:
    - GET /notifications/ - List notifications
    - POST /notifications/mark_all_read/ - Mark all as read
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MessageNotificationSerializer
    filter_backends = [filters.OrderingFilter]
    ordering = ['-created_at']

    def get_queryset(self):
        """Return notifications for current user"""
        queryset = MessageNotification.objects.filter(
            user=self.request.user
        ).select_related('message', 'message__conversation', 'message__sender')

        # Filter by read status
        unread = self.request.query_params.get('unread', None)
        if unread is not None and unread.lower() == 'true':
            queryset = queryset.filter(is_read=False)

        return queryset

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Mark all notifications as read"""
        updated = MessageNotification.objects.filter(
            user=request.user,
            is_read=False
        ).update(is_read=True, read_at=timezone.now())
        
        return Response({
            'status': 'all notifications marked as read',
            'count': updated
        })


@receiver(post_save, sender=Message)
def create_message_notification(sender, instance, created, **kwargs):
    """
    Signal to create a message notification when a new message is created.
    Also integrates with the global notifications system.
    """
    if created:
        # Get the conversation and exclude the sender from participants
        conversation = instance.conversation
        participants = conversation.participants.exclude(id=instance.sender.id)
        
        # Create a notification for each participant in messaging system
        for participant in participants:
            MessageNotification.objects.create(
                message=instance,
                conversation=conversation,
                user=participant,
                notification_type='new_message'
            )
            
            # Also create a global notification
            try:
                from apps.notifications.services import NotificationService
                notification_service = NotificationService()
                notification_service.send_message_notification(
                    user_id=str(participant.id),
                    message_id=str(instance.id),
                    conversation_id=str(conversation.id),
                    sender_name=instance.sender.get_full_name(),
                    message_preview=instance.content,
                    priority='normal'
                )
            except Exception as e:
                logger.error(f"Error creating global notification for message: {e}")
