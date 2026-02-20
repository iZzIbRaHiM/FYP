"""
Serializers for notifications app.
"""
from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Serializer for notification model."""
    
    type = serializers.CharField(source='notification_type', read_only=True)
    
    class Meta:
        model = Notification
        fields = [
            'id',
            'title',
            'message',
            'type',
            'notification_type',
            'priority',
            'is_read',
            'action_url',
            'related_appointment_id',
            'related_diagnosis_id',
            'related_message_id',
            'created_at',
            'read_at',
        ]
        read_only_fields = ['id', 'created_at', 'read_at', 'type']


class NotificationUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating notification."""
    
    class Meta:
        model = Notification
        fields = ['is_read']
    
    def update(self, instance, validated_data):
        """Update notification and set read_at timestamp if marking as read."""
        is_read = validated_data.get('is_read')
        
        if is_read is not None:
            if is_read and not instance.is_read:
                instance.mark_as_read()
            elif not is_read and instance.is_read:
                instance.mark_as_unread()
        
        return instance


class NotificationCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating notifications."""
    
    class Meta:
        model = Notification
        fields = [
            'user',
            'title',
            'message',
            'notification_type',
            'priority',
            'action_url',
            'related_appointment_id',
            'related_diagnosis_id',
            'related_message_id',
        ]
    
    def create(self, validated_data):
        """Create a new notification."""
        return Notification.objects.create(**validated_data)
