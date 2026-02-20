"""
Django Admin Configuration for Messaging App
"""
from django.contrib import admin
from .models import Conversation, Message, MessageAttachment, MessageNotification


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    """Admin interface for Conversation model"""
    list_display = ['id', 'subject', 'conversation_type', 'created_at', 'last_message_at', 'is_archived']
    list_filter = ['conversation_type', 'is_archived', 'created_at']
    search_fields = ['subject', 'participants__username', 'participants__email']
    filter_horizontal = ['participants']
    readonly_fields = ['created_at', 'updated_at', 'last_message_at']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Conversation Info', {
            'fields': ('subject', 'conversation_type', 'participants')
        }),
        ('Status', {
            'fields': ('is_archived',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'last_message_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    """Admin interface for Message model"""
    list_display = ['id', 'conversation', 'sender', 'content_preview', 'is_read', 'created_at']
    list_filter = ['is_read', 'created_at', 'conversation__conversation_type']
    search_fields = ['content', 'sender__username', 'conversation__subject']
    readonly_fields = ['created_at', 'updated_at', 'read_at']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Message Info', {
            'fields': ('conversation', 'sender', 'parent_message', 'content')
        }),
        ('Status', {
            'fields': ('is_read', 'read_at')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def content_preview(self, obj):
        """Show first 50 characters of message content"""
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content Preview'


@admin.register(MessageAttachment)
class MessageAttachmentAdmin(admin.ModelAdmin):
    """Admin interface for MessageAttachment model"""
    list_display = ['id', 'message', 'file_name', 'file_type', 'file_size_display', 'uploaded_at']
    list_filter = ['file_type', 'uploaded_at']
    search_fields = ['file_name', 'message__content']
    readonly_fields = ['uploaded_at', 'file_size_display']
    date_hierarchy = 'uploaded_at'
    
    fieldsets = (
        ('Attachment Info', {
            'fields': ('message', 'file', 'file_name', 'file_type')
        }),
        ('Metadata', {
            'fields': ('file_size_display', 'uploaded_at'),
            'classes': ('collapse',)
        }),
    )
    
    def file_size_display(self, obj):
        """Display file size in human-readable format"""
        size = obj.file_size
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024.0:
                return f"{size:.2f} {unit}"
            size /= 1024.0
        return f"{size:.2f} TB"
    file_size_display.short_description = 'File Size'


@admin.register(MessageNotification)
class MessageNotificationAdmin(admin.ModelAdmin):
    """Admin interface for MessageNotification model"""
    list_display = ['id', 'user', 'message_preview', 'is_read', 'created_at', 'read_at']
    list_filter = ['is_read', 'created_at']
    search_fields = ['user__username', 'message__content']
    readonly_fields = ['created_at', 'read_at']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Notification Info', {
            'fields': ('message', 'user')
        }),
        ('Status', {
            'fields': ('is_read', 'read_at')
        }),
        ('Timestamp', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    def message_preview(self, obj):
        """Show first 50 characters of message content"""
        content = obj.message.content
        return content[:50] + '...' if len(content) > 50 else content
    message_preview.short_description = 'Message Preview'
