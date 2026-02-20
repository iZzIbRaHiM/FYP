"""
Serializers for messaging app.
"""
from rest_framework import serializers
from .models import Conversation, Message, MessageAttachment, MessageNotification
from django.contrib.auth import get_user_model

User = get_user_model()


class MessageAttachmentSerializer(serializers.ModelSerializer):
    """Serializer for message attachments."""
    
    file_size_display = serializers.SerializerMethodField()
    
    class Meta:
        model = MessageAttachment
        fields = [
            'id', 'file', 'file_name', 'file_size',
            'file_size_display', 'file_type', 'uploaded_at'
        ]
        read_only_fields = ['id', 'file_size', 'file_type', 'uploaded_at']
    
    def get_file_size_display(self, obj):
        """Display file size in human-readable format."""
        size = obj.file_size
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024.0:
                return f"{size:.2f} {unit}"
            size /= 1024.0
        return f"{size:.2f} TB"


class MessageSerializer(serializers.ModelSerializer):
    """Serializer for messages."""
    
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    attachments = MessageAttachmentSerializer(many=True, read_only=True)
    
    class Meta:
        model = Message
        fields = [
            'id', 'conversation', 'sender', 'sender_name',
            'content', 'is_read', 'read_at', 'parent_message',
            'attachments', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'sender', 'is_read', 'read_at', 'created_at', 'updated_at']


class MessageCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating messages."""
    
    class Meta:
        model = Message
        fields = ['conversation', 'content', 'parent_message']


class ConversationListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for conversation list view."""
    
    participants_names = serializers.SerializerMethodField()
    last_message_preview = serializers.SerializerMethodField()
    unread_count = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = Conversation
        fields = [
            'id', 'subject', 'conversation_type', 'participants_names',
            'is_archived', 'last_message_preview', 'unread_count',
            'last_message_at', 'created_at'
        ]
    
    def get_participants_names(self, obj):
        """Get list of participant names."""
        return [p.get_full_name() for p in obj.participants.all()]
    
    def get_last_message_preview(self, obj):
        """Get preview of last message."""
        last_msg = obj.messages.order_by('-created_at').first()
        if last_msg:
            return {
                'content': last_msg.content[:50] + '...' if len(last_msg.content) > 50 else last_msg.content,
                'sender': last_msg.sender.get_full_name(),
                'created_at': last_msg.created_at
            }
        return None


class ConversationSerializer(serializers.ModelSerializer):
    """Detailed serializer for conversations."""
    
    participants_details = serializers.SerializerMethodField()
    messages_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Conversation
        fields = [
            'id', 'subject', 'conversation_type', 'participants',
            'participants_details', 'is_archived', 'appointment',
            'messages_count', 'created_at', 'updated_at', 'last_message_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'last_message_at']
    
    def get_participants_details(self, obj):
        """Get participant details."""
        return [{
            'id': p.id,
            'name': p.get_full_name(),
            'role': getattr(p, 'role', None)
        } for p in obj.participants.all()]
    
    def get_messages_count(self, obj):
        """Get total message count."""
        return obj.messages.count()


class MessageNotificationSerializer(serializers.ModelSerializer):
    """Serializer for message notifications."""
    
    message_preview = serializers.SerializerMethodField()
    sender_name = serializers.SerializerMethodField()
    
    class Meta:
        model = MessageNotification
        fields = [
            'id', 'message', 'user', 'message_preview',
            'sender_name', 'is_read', 'read_at', 'created_at'
        ]
        read_only_fields = ['id', 'is_read', 'read_at', 'created_at']
    
    def get_message_preview(self, obj):
        """Get message content preview."""
        content = obj.message.content
        return content[:100] + '...' if len(content) > 100 else content
    
    def get_sender_name(self, obj):
        """Get sender name."""
        return obj.message.sender.get_full_name()
