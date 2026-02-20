"""
Admin configuration for accounts app.
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.html import format_html
from .models import User, UserProfile, UserSettings


class UserProfileInline(admin.StackedInline):
    """Inline admin for user profile."""
    model = UserProfile
    fk_name = 'user'
    can_delete = False
    verbose_name_plural = 'Profile'
    fieldsets = (
        ('Personal Information', {
            'fields': ('bio', 'avatar', 'gender')
        }),
        ('Contact Information', {
            'fields': ('address', 'city', 'state', 'country', 'postal_code')
        }),
        ('Patient Information', {
            'fields': ('assigned_dentist', 'blood_type', 'allergies', 'emergency_contact', 'medical_history'),
            'classes': ('collapse',)
        }),
        ('Dentist Information', {
            'fields': ('license_number', 'specialization', 'clinic_name', 'clinic_address', 'years_of_experience'),
            'classes': ('collapse',)
        }),
    )


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin configuration for User model."""
    
    inlines = [UserProfileInline]
    
    list_display = ('email', 'username', 'first_name', 'last_name', 'role', 'is_active', 'is_verified', 'created_at')
    list_filter = ('role', 'is_active', 'is_verified', 'is_staff', 'is_superuser', 'created_at')
    search_fields = ('email', 'username', 'first_name', 'last_name', 'phone')
    ordering = ('-created_at',)
    
    fieldsets = (
        (None, {
            'fields': ('email', 'username', 'password')
        }),
        ('Personal Information', {
            'fields': ('first_name', 'last_name', 'phone', 'date_of_birth')
        }),
        ('Permissions', {
            'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'is_verified', 'groups', 'user_permissions')
        }),
        ('Important dates', {
            'fields': ('last_login', 'date_joined', 'created_at', 'updated_at')
        }),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'username', 'password1', 'password2', 'role'),
        }),
    )
    
    readonly_fields = ('created_at', 'updated_at', 'date_joined')
    
    def get_inline_instances(self, request, obj=None):
        """Only show inlines when editing existing user."""
        if not obj:
            return []
        return super().get_inline_instances(request, obj)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """Admin configuration for UserProfile model."""
    
    list_display = ('user', 'role_display', 'specialization', 'license_number', 'updated_at')
    list_filter = ('user__role', 'specialization', 'blood_type')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'license_number', 'clinic_name')
    readonly_fields = ('created_at', 'updated_at')
    
    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Personal Information', {
            'fields': ('bio', 'avatar', 'gender')
        }),
        ('Contact Information', {
            'fields': ('address', 'city', 'state', 'country', 'postal_code')
        }),
        ('Patient Information', {
            'fields': ('assigned_dentist', 'blood_type', 'allergies', 'emergency_contact', 'medical_history'),
            'classes': ('collapse',)
        }),
        ('Dentist Information', {
            'fields': ('license_number', 'specialization', 'clinic_name', 'clinic_address', 'years_of_experience'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def role_display(self, obj):
        """Display user role with color coding."""
        colors = {
            'patient': '#10b981',
            'dentist': '#3b82f6',
            'admin': '#ef4444',
        }
        color = colors.get(obj.user.role, '#6b7280')
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            color,
            obj.user.get_role_display()
        )
    role_display.short_description = 'Role'


@admin.register(UserSettings)
class UserSettingsAdmin(admin.ModelAdmin):
    """Admin configuration for UserSettings model."""
    
    list_display = ('user', 'email_notifications', 'language', 'profile_visibility', 'updated_at')
    list_filter = ('email_notifications', 'sms_notifications', 'profile_visibility', 'language')
    search_fields = ('user__email', 'user__first_name', 'user__last_name')
    readonly_fields = ('created_at', 'updated_at')
    
    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Notification Preferences', {
            'fields': (
                'email_notifications',
                'sms_notifications',
                'appointment_notifications',
                'diagnosis_notifications',
                'message_notifications',
                'report_notifications',
            )
        }),
        ('Privacy Settings', {
            'fields': ('profile_visibility', 'share_data_for_research')
        }),
        ('General Preferences', {
            'fields': ('language', 'timezone')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
