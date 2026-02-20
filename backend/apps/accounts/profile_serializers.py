"""
User Profile Management Serializers - BITE AI Platform
M25 - User Profile Management Screen
"""

from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from apps.accounts.models import UserProfile

User = get_user_model()


class ProfilePictureSerializer(serializers.Serializer):
    """FR25.1: Profile picture upload"""
    
    profile_picture = serializers.ImageField(
        max_length=None,
        use_url=True,
        required=True
    )
    
    def validate_profile_picture(self, value):
        """Validate max file size of 5MB"""
        if value.size > 5 * 1024 * 1024:  # 5MB
            raise serializers.ValidationError("Image file size cannot exceed 5MB")
        
        # Validate image format
        if not value.content_type.startswith('image/'):
            raise serializers.ValidationError("File must be an image")
        
        return value


class PersonalInformationSerializer(serializers.ModelSerializer):
    """FR25.2: Personal information section"""
    
    email = serializers.EmailField(required=True)
    first_name = serializers.CharField(required=True, max_length=150)
    last_name = serializers.CharField(required=True, max_length=150)
    phone = serializers.CharField(required=False, allow_blank=True, max_length=20)
    date_of_birth = serializers.DateField(required=False, allow_null=True)
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'phone', 'date_of_birth']
    
    def validate_email(self, value):
        """Email changes require re-verification"""
        user = self.instance
        if user and user.email != value:
            # Check if email already exists
            if User.objects.exclude(pk=user.pk).filter(email=value).exists():
                raise serializers.ValidationError("This email is already in use")
            # Email will be marked as unverified in the view
        return value


class ProfessionalInformationSerializer(serializers.ModelSerializer):
    """FR25.3: Dentist-specific professional fields"""
    
    license_number = serializers.CharField(required=False, allow_blank=True, max_length=50)
    specialization = serializers.CharField(required=False, allow_blank=True, max_length=100)
    clinic_name = serializers.CharField(required=False, allow_blank=True, max_length=200)
    bio = serializers.CharField(required=False, allow_blank=True)
    
    class Meta:
        model = UserProfile
        fields = ['license_number', 'specialization', 'clinic_name', 'bio']


class MedicalHistorySerializer(serializers.Serializer):
    """FR25.4: Patient medical history"""
    
    allergies = serializers.CharField(required=False, allow_blank=True)
    blood_type = serializers.CharField(required=False, allow_blank=True, max_length=10)
    emergency_contact = serializers.CharField(required=False, allow_blank=True, max_length=100)
    medical_history = serializers.JSONField(required=False)
    critical_updates = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True
    )
    
    def validate_blood_type(self, value):
        """Validate blood type format"""
        valid_types = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
        if value and value not in valid_types:
            raise serializers.ValidationError(f"Invalid blood type. Must be one of: {', '.join(valid_types)}")
        return value


class PasswordChangeSerializer(serializers.Serializer):
    """FR25.5: Password change section"""
    
    current_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True)
    confirm_password = serializers.CharField(required=True, write_only=True)
    
    def validate_current_password(self, value):
        """Validate current password"""
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect")
        return value
    
    def validate_new_password(self, value):
        """Validate new password meets complexity requirements"""
        validate_password(value)
        return value
    
    def validate(self, attrs):
        """Validate passwords match"""
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match"})
        
        if attrs['current_password'] == attrs['new_password']:
            raise serializers.ValidationError({"new_password": "New password must be different from current password"})
        
        return attrs


class NotificationPreferencesSerializer(serializers.Serializer):
    """FR25.6: Notification preferences"""
    
    email_notifications = serializers.BooleanField(default=True)
    sms_notifications = serializers.BooleanField(default=False)
    appointment_reminders = serializers.BooleanField(default=True)
    diagnosis_updates = serializers.BooleanField(default=True)
    system_announcements = serializers.BooleanField(default=True)
    marketing_emails = serializers.BooleanField(default=False)


class PrivacySettingsSerializer(serializers.Serializer):
    """FR25.7: Privacy settings (patient-specific)"""
    
    VISIBILITY_CHOICES = [
        ('dentist_only', 'Dentist Only'),
        ('healthcare_team', 'Healthcare Team'),
        ('private', 'Private'),
    ]
    
    results_visibility = serializers.ChoiceField(
        choices=VISIBILITY_CHOICES,
        default='dentist_only'
    )
    share_anonymous_data = serializers.BooleanField(default=False)
    allow_research_use = serializers.BooleanField(default=False)


class UserProfileSerializer(serializers.ModelSerializer):
    """
    FR25.1-FR25.9: Complete user profile serializer
    Combines all profile sections
    """
    
    # User fields
    email = serializers.EmailField(source='user.email')
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')
    phone = serializers.CharField(source='user.phone', allow_blank=True)
    date_of_birth = serializers.DateField(source='user.date_of_birth', allow_null=True)
    role = serializers.CharField(source='user.role', read_only=True)
    
    # Profile picture
    avatar_url = serializers.SerializerMethodField()
    
    # Professional info (dentist only)
    professional_info = serializers.SerializerMethodField()
    
    # Medical history (patient only)
    medical_info = serializers.SerializerMethodField()
    
    # Preferences (stored in JSONField)
    notification_preferences = serializers.JSONField(default=dict)
    privacy_settings = serializers.JSONField(default=dict)
    
    class Meta:
        model = UserProfile
        fields = [
            'email', 'first_name', 'last_name', 'phone', 'date_of_birth',
            'role', 'avatar_url', 'bio', 'professional_info', 'medical_info',
            'notification_preferences', 'privacy_settings'
        ]
    
    def get_avatar_url(self, obj):
        """Get profile picture URL"""
        if obj.avatar:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.avatar.url)
        return None
    
    def get_professional_info(self, obj):
        """Get dentist professional information"""
        if obj.user.role == 'dentist':
            return {
                'license_number': obj.license_number,
                'specialization': obj.specialization,
                'clinic_name': obj.clinic_name
            }
        return None
    
    def get_medical_info(self, obj):
        """Get patient medical information"""
        if obj.user.role == 'patient':
            return {
                'allergies': obj.allergies,
                'blood_type': obj.blood_type,
                'emergency_contact': obj.emergency_contact,
                'medical_history': obj.medical_history
            }
        return None


class AccountDeactivationSerializer(serializers.Serializer):
    """FR25.9: Account deactivation"""
    
    reason = serializers.CharField(required=True)
    confirmation = serializers.BooleanField(required=True)
    password = serializers.CharField(required=True, write_only=True)
    
    def validate_confirmation(self, value):
        """Ensure user confirmed deactivation"""
        if not value:
            raise serializers.ValidationError("You must confirm account deactivation")
        return value
    
    def validate_password(self, value):
        """Validate password for security"""
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Incorrect password")
        return value
