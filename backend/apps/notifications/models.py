"""
Notifications app models.
Handles user notifications for appointments, diagnoses, messages, and system alerts.
"""
from django.db import models
from django.contrib.auth import get_user_model
import uuid

User = get_user_model()


class Notification(models.Model):
    """
    User notification model.
    Stores notifications for various events in the system.
    """
    
    NOTIFICATION_TYPES = [
        ('appointment', 'Appointment'),
        ('diagnosis', 'Diagnosis'),
        ('message', 'Message'),
        ('system', 'System'),
        ('report', 'Report'),
        ('feedback', 'Feedback'),
        ('verification', 'Verification'),
        ('reminder', 'Reminder'),
    ]
    
    PRIORITY_LEVELS = [
        ('low', 'Low'),
        ('normal', 'Normal'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications',
        help_text='User who receives this notification'
    )
    
    title = models.CharField(max_length=200, help_text='Notification title')
    message = models.TextField(help_text='Notification message content')
    
    notification_type = models.CharField(
        max_length=50,
        choices=NOTIFICATION_TYPES,
        default='system',
        help_text='Type of notification'
    )
    
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_LEVELS,
        default='normal',
        help_text='Priority level'
    )
    
    is_read = models.BooleanField(
        default=False,
        help_text='Whether notification has been read'
    )
    
    action_url = models.CharField(
        max_length=500,
        blank=True,
        help_text='URL to navigate when notification is clicked'
    )
    
    # Optional related objects
    related_appointment_id = models.UUIDField(null=True, blank=True)
    related_diagnosis_id = models.UUIDField(null=True, blank=True)
    related_message_id = models.UUIDField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['notification_type']),
        ]
    
    def __str__(self):
        return f"{self.title} - {self.user.email}"
    
    def mark_as_read(self):
        """Mark this notification as read."""
        if not self.is_read:
            self.is_read = True
            from django.utils import timezone
            self.read_at = timezone.now()
            self.save(update_fields=['is_read', 'read_at'])
    
    def mark_as_unread(self):
        """Mark this notification as unread."""
        if self.is_read:
            self.is_read = False
            self.read_at = None
            self.save(update_fields=['is_read', 'read_at'])
