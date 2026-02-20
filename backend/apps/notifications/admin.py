"""
Admin configuration for notifications app.
"""
from django.contrib import admin
from django.utils.html import format_html
from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    """Admin interface for Notification model."""
    
    list_display = [
        'title',
        'user_email',
        'notification_type_badge',
        'priority_badge',
        'is_read_display',
        'created_at',
    ]
    
    list_filter = [
        'notification_type',
        'priority',
        'is_read',
        'created_at',
    ]
    
    search_fields = [
        'title',
        'message',
        'user__email',
        'user__first_name',
        'user__last_name',
    ]
    
    readonly_fields = [
        'id',
        'created_at',
        'read_at',
    ]
    
    fieldsets = (
        ('Notification Details', {
            'fields': ('id', 'user', 'title', 'message')
        }),
        ('Classification', {
            'fields': ('notification_type', 'priority', 'action_url')
        }),
        ('Status', {
            'fields': ('is_read', 'read_at')
        }),
        ('Related Objects', {
            'fields': (
                'related_appointment_id',
                'related_diagnosis_id',
                'related_message_id',
            ),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    ordering = ['-created_at']
    date_hierarchy = 'created_at'
    
    def user_email(self, obj):
        """Display user email."""
        return obj.user.email
    user_email.short_description = 'User'
    user_email.admin_order_field = 'user__email'
    
    def notification_type_badge(self, obj):
        """Display notification type with color."""
        colors = {
            'appointment': '#3b82f6',  # blue
            'diagnosis': '#10b981',    # green
            'message': '#8b5cf6',      # purple
            'system': '#6b7280',       # gray
            'report': '#f59e0b',       # amber
            'feedback': '#ec4899',     # pink
            'verification': '#14b8a6', # teal
            'reminder': '#f97316',     # orange
        }
        color = colors.get(obj.notification_type, '#6b7280')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 600;">{}</span>',
            color,
            obj.get_notification_type_display()
        )
    notification_type_badge.short_description = 'Type'
    
    def priority_badge(self, obj):
        """Display priority with color."""
        colors = {
            'low': '#10b981',      # green
            'normal': '#3b82f6',   # blue
            'high': '#f59e0b',     # amber
            'urgent': '#ef4444',   # red
        }
        color = colors.get(obj.priority, '#6b7280')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 600;">{}</span>',
            color,
            obj.get_priority_display().upper()
        )
    priority_badge.short_description = 'Priority'
    
    def is_read_display(self, obj):
        """Display read status with icon."""
        if obj.is_read:
            return format_html(
                '<span style="color: #10b981;">✓ Read</span>'
            )
        return format_html(
            '<span style="color: #ef4444; font-weight: 600;">● Unread</span>'
        )
    is_read_display.short_description = 'Status'
    is_read_display.admin_order_field = 'is_read'
    
    actions = ['mark_as_read', 'mark_as_unread', 'delete_selected']
    
    def mark_as_read(self, request, queryset):
        """Mark selected notifications as read."""
        from django.utils import timezone
        count = queryset.filter(is_read=False).update(
            is_read=True,
            read_at=timezone.now()
        )
        self.message_user(request, f'{count} notifications marked as read.')
    mark_as_read.short_description = 'Mark selected as read'
    
    def mark_as_unread(self, request, queryset):
        """Mark selected notifications as unread."""
        count = queryset.filter(is_read=True).update(
            is_read=False,
            read_at=None
        )
        self.message_user(request, f'{count} notifications marked as unread.')
    mark_as_unread.short_description = 'Mark selected as unread'
