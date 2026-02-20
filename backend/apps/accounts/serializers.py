"""
Serializers for the accounts app.
Handles user registration, authentication, and profile management.
"""
from typing import Any, Dict
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import UserProfile, UserSettings

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for user profile information."""
    
    class Meta:
        model = UserProfile
        fields = [
            'bio',
            'avatar',
            'medical_history',
            'allergies',
            'emergency_contact',
            'blood_type',
            'license_number',
            'specialization',
            'clinic_name',
            'clinic_address',
            'years_of_experience',
            'address',
            'city',
            'state',
            'country',
            'postal_code',
            'gender',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user information."""
    
    profile = UserProfileSerializer(read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'phone',
            'date_of_birth',
            'is_active',
            'is_verified',
            'created_at',
            'updated_at',
            'profile',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'is_verified']


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""
    
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    
    class Meta:
        model = User
        fields = [
            'email',
            'first_name',
            'last_name',
            'phone',
            'role',
            'password',
            'password_confirm',
        ]
    
    def validate(self, attrs):
        """Validate registration data."""
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({
                'password_confirm': 'Passwords do not match.'
            })
        # Normalize role to lowercase (model expects 'patient', 'dentist', 'admin')
        if attrs.get('role') and isinstance(attrs['role'], str):
            attrs['role'] = attrs['role'].lower().strip()
        # Validate password strength
        try:
            validate_password(attrs['password'])
        except ValidationError as e:
            raise serializers.ValidationError({'password': list(e.messages)})
        return attrs
    
    def create(self, validated_data):
        """Create a new user."""
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        
        # Auto-generate username from email if not provided
        if 'username' not in validated_data:
            validated_data['username'] = validated_data['email'].split('@')[0]
        
        user = User.objects.create_user(
            password=password,
            **validated_data
        )
        
        return user


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for password change."""
    
    old_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    new_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    new_password_confirm = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )
    
    def validate(self, attrs: Dict[str, Any]) -> Dict[str, Any]:
        """Validate password change data."""
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({
                'new_password_confirm': 'Passwords do not match.'
            })
        
        # Validate password strength
        try:
            validate_password(attrs['new_password'])
        except ValidationError as e:
            raise serializers.ValidationError({'new_password': list(e.messages)})
        
        return attrs


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile."""
    
    first_name = serializers.CharField(source='user.first_name', required=False)
    last_name = serializers.CharField(source='user.last_name', required=False)
    email = serializers.EmailField(source='user.email', required=False, read_only=True)
    phone = serializers.CharField(source='user.phone', required=False)
    date_of_birth = serializers.DateField(source='user.date_of_birth', required=False)
    
    class Meta:
        model = UserProfile
        fields = [
            'first_name',
            'last_name',
            'email',
            'phone',
            'date_of_birth',
            'gender',
            'address',
            'city',
            'state',
            'country',
            'postal_code',
            'bio',
            'avatar',
            # Patient-specific
            'allergies',
            'emergency_contact',
            'blood_type',
            # Dentist-specific
            'specialization',
            'license_number',
            'clinic_name',
            'clinic_address',
            'years_of_experience',
        ]
    
    def update(self, instance: UserProfile, validated_data: Dict[str, Any]) -> UserProfile:
        """Update user profile."""
        user_data = validated_data.pop('user', {})
        
        # Update user fields
        if user_data:
            for attr, value in user_data.items():
                setattr(instance.user, attr, value)
            instance.user.save()
        
        # Update profile fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        return instance


class UserSettingsSerializer(serializers.ModelSerializer):
    """Serializer for user settings and preferences."""
    
    notifications = serializers.SerializerMethodField()
    privacy = serializers.SerializerMethodField()
    
    class Meta:
        model = UserSettings
        fields = [
            'notifications',
            'privacy',
            'language',
            'timezone',
        ]
    
    def get_notifications(self, obj):
        """Get notification preferences."""
        return {
            'email': obj.email_notifications,
            'sms': obj.sms_notifications,
            'appointments': obj.appointment_notifications,
            'diagnoses': obj.diagnosis_notifications,
            'messages': obj.message_notifications,
            'reports': obj.report_notifications,
        }
    
    def get_privacy(self, obj):
        """Get privacy settings."""
        return {
            'profile_visibility': obj.profile_visibility,
            'share_data_for_research': obj.share_data_for_research,
        }
    
    def update(self, instance, validated_data):
        """Update user settings."""
        # Extract nested data
        notifications = self.initial_data.get('notifications', {})
        privacy = self.initial_data.get('privacy', {})
        
        # Update notification settings
        if notifications:
            instance.email_notifications = notifications.get('email', instance.email_notifications)
            instance.sms_notifications = notifications.get('sms', instance.sms_notifications)
            instance.appointment_notifications = notifications.get('appointments', instance.appointment_notifications)
            instance.diagnosis_notifications = notifications.get('diagnoses', instance.diagnosis_notifications)
            instance.message_notifications = notifications.get('messages', instance.message_notifications)
            instance.report_notifications = notifications.get('reports', instance.report_notifications)
        
        # Update privacy settings
        if privacy:
            instance.profile_visibility = privacy.get('profile_visibility', instance.profile_visibility)
            instance.share_data_for_research = privacy.get('share_data_for_research', instance.share_data_for_research)
        
        # Update general preferences
        instance.language = validated_data.get('language', instance.language)
        instance.timezone = validated_data.get('timezone', instance.timezone)
        
        instance.save()
        return instance
