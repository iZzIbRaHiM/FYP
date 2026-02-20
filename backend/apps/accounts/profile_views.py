"""
User Profile Management Views - BITE AI Platform
M25 - User Profile Management Screen
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import default_token_generator
from PIL import Image
import io
import logging

from apps.accounts.models import UserProfile
from apps.accounts.profile_serializers import (
    UserProfileSerializer,
    ProfilePictureSerializer,
    PersonalInformationSerializer,
    ProfessionalInformationSerializer,
    MedicalHistorySerializer,
    PasswordChangeSerializer,
    NotificationPreferencesSerializer,
    PrivacySettingsSerializer,
    AccountDeactivationSerializer
)
from apps.audit.models import AuditLog

User = get_user_model()
logger = logging.getLogger(__name__)


class UserProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for User Profile Management (M25)
    
    Handles all profile management functionality:
    - Profile picture upload
    - Personal information
    - Professional information (dentists)
    - Medical history (patients)
    - Password changes
    - Notification preferences
    - Privacy settings
    - Account deactivation
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer
    parser_classes = (MultiPartParser, FormParser)
    
    def get_queryset(self):
        """Users can only access their own profile"""
        return UserProfile.objects.filter(user=self.request.user).select_related('user')
    
    def get_object(self):
        """Get or create profile for current user"""
        profile, created = UserProfile.objects.get_or_create(user=self.request.user)
        return profile
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """
        Get current user's complete profile
        Combines all FR25.1-FR25.7 data
        """
        profile = self.get_object()
        serializer = UserProfileSerializer(profile, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser])
    def upload_picture(self, request):
        """
        FR25.1: Upload profile picture
        - Maximum 5MB file size
        - Automatically crops to square
        """
        serializer = ProfilePictureSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        profile = self.get_object()
        image_file = serializer.validated_data['profile_picture']
        
        try:
            # Open and process image
            image = Image.open(image_file)
            
            # Convert to RGB if necessary
            if image.mode not in ('RGB', 'RGBA'):
                image = image.convert('RGB')
            
            # Crop to square (center crop)
            width, height = image.size
            min_dim = min(width, height)
            left = (width - min_dim) // 2
            top = (height - min_dim) // 2
            right = left + min_dim
            bottom = top + min_dim
            
            cropped = image.crop((left, top, right, bottom))
            
            # Resize to standard size (500x500)
            cropped = cropped.resize((500, 500), Image.Resampling.LANCZOS)
            
            # Save to BytesIO
            output = io.BytesIO()
            cropped.save(output, format='JPEG', quality=90)
            output.seek(0)
            
            # Save to profile
            filename = f"profile_{request.user.id}.jpg"
            profile.avatar.save(filename, ContentFile(output.read()), save=True)
            
            # Log the change
            self._log_profile_change(request.user, 'profile_picture_updated')
            
            return Response({
                'message': 'Profile picture uploaded successfully',
                'avatar_url': request.build_absolute_uri(profile.avatar.url)
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error processing profile picture: {str(e)}")
            return Response(
                {'error': 'Failed to process image'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['put', 'patch'])
    def personal_info(self, request):
        """
        FR25.2: Update personal information
        Email changes require re-verification
        """
        profile = self.get_object()
        user = request.user
        
        serializer = PersonalInformationSerializer(
            user,
            data=request.data,
            partial=request.method == 'PATCH'
        )
        serializer.is_valid(raise_exception=True)
        
        # Capture old email before save
        old_email = user.email
        
        # Check if email changed
        email_changed = 'email' in serializer.validated_data and \
                       serializer.validated_data['email'] != user.email
        
        # Save user data
        serializer.save()
        
        # If email changed, mark as unverified and audit with old/new
        if email_changed:
            new_email = serializer.validated_data['email']
            user.is_verified = False
            user.save()
            
            # Send verification email to new email address
            try:
                self._send_verification_email(user)
            except Exception as e:
                logger.error(f"Failed to send verification email to {user.email}: {str(e)}")
            
            self._log_profile_change(user, 'email_changed', {
                'old_email': old_email,
                'new_email': new_email
            })
            
            return Response({
                'message': 'Personal information updated. Please verify your new email address.',
                'email_verification_required': True
            }, status=status.HTTP_200_OK)
        
        self._log_profile_change(user, 'personal_info_updated')
        
        return Response({
            'message': 'Personal information updated successfully',
            'data': serializer.data
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['put', 'patch'])
    def professional_info(self, request):
        """
        FR25.3: Update dentist professional information
        Only accessible by dentists
        """
        if request.user.role != 'dentist':
            return Response(
                {'error': 'This endpoint is only accessible by dentists'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        profile = self.get_object()
        
        serializer = ProfessionalInformationSerializer(
            profile,
            data=request.data,
            partial=request.method == 'PATCH'
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        
        self._log_profile_change(request.user, 'professional_info_updated')
        
        return Response({
            'message': 'Professional information updated successfully',
            'data': serializer.data
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['put', 'patch'])
    def medical_history(self, request):
        """
        FR25.4: Update patient medical history
        Critical updates are flagged for dentist review
        """
        if request.user.role != 'patient':
            return Response(
                {'error': 'This endpoint is only accessible by patients'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        profile = self.get_object()
        
        serializer = MedicalHistorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Update profile fields
        for field in ['allergies', 'blood_type', 'emergency_contact', 'medical_history']:
            if field in serializer.validated_data:
                setattr(profile, field, serializer.validated_data[field])
        
        profile.save()
        
        # Flag critical updates
        critical_updates = serializer.validated_data.get('critical_updates', [])
        if critical_updates:
            self._flag_critical_updates(request.user, critical_updates)
        
        self._log_profile_change(request.user, 'medical_history_updated', {
            'critical_updates': critical_updates
        })
        
        return Response({
            'message': 'Medical history updated successfully',
            'critical_updates_flagged': len(critical_updates) > 0
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def change_password(self, request):
        """
        FR25.5: Change password
        New password must meet complexity requirements
        """
        serializer = PasswordChangeSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        
        # Set new password
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        
        self._log_profile_change(request.user, 'password_changed')
        
        return Response({
            'message': 'Password changed successfully. Please log in again with your new password.'
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get', 'put'])
    def notification_preferences(self, request):
        """
        FR25.6: Configure notification preferences
        Users can opt out of non-essential notifications
        """
        profile = self.get_object()
        
        if request.method == 'GET':
            preferences = profile.notification_preferences or {}
            return Response(preferences)
        
        # PUT - update preferences
        serializer = NotificationPreferencesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        profile.notification_preferences = serializer.validated_data
        profile.save()
        
        self._log_profile_change(request.user, 'notification_preferences_updated')
        
        return Response({
            'message': 'Notification preferences updated successfully',
            'preferences': serializer.validated_data
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get', 'put'])
    def privacy_settings(self, request):
        """
        FR25.7: Configure privacy settings
        Default privacy level is "dentist only" for patients
        """
        profile = self.get_object()
        
        if request.method == 'GET':
            settings = profile.privacy_settings or {'results_visibility': 'dentist_only'}
            return Response(settings)
        
        # PUT - update settings
        serializer = PrivacySettingsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        profile.privacy_settings = serializer.validated_data
        profile.save()
        
        self._log_profile_change(request.user, 'privacy_settings_updated')
        
        return Response({
            'message': 'Privacy settings updated successfully',
            'settings': serializer.validated_data
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def deactivate_account(self, request):
        """
        FR25.9: Request account deactivation
        Requires confirmation and password verification
        """
        serializer = AccountDeactivationSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        
        # Deactivate user
        user.is_active = False
        user.save()
        
        # Blacklist all outstanding JWT refresh tokens for this user
        try:
            from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
            for token in OutstandingToken.objects.filter(user=user):
                try:
                    BlacklistedToken.objects.get_or_create(token=token)
                except Exception:
                    continue
        except Exception as e:
            logger.warning(f"Could not blacklist tokens for user {user.id}: {str(e)}")
        
        # Log deactivation
        self._log_profile_change(user, 'account_deactivated', {
            'reason': serializer.validated_data['reason'],
            'deactivated_at': timezone.now().isoformat()
        })
        
        return Response({
            'message': 'Your account has been deactivated successfully. Active sessions have been revoked.'
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def save_changes(self, request):
        """
        FR25.8: Save all profile changes
        Changes are logged with timestamp for audit purposes
        """
        profile = self.get_object()
        user = request.user
        
        # Update all provided fields
        changes_made = []
        
        # User fields
        user_fields = ['first_name', 'last_name', 'phone', 'date_of_birth']
        for field in user_fields:
            if field in request.data:
                setattr(user, field, request.data[field])
                changes_made.append(field)
        
        # Profile fields based on role
        if user.role == 'dentist':
            dentist_fields = ['license_number', 'specialization', 'clinic_name', 'bio']
            for field in dentist_fields:
                if field in request.data:
                    setattr(profile, field, request.data[field])
                    changes_made.append(field)
        
        elif user.role == 'patient':
            patient_fields = ['allergies', 'blood_type', 'emergency_contact']
            for field in patient_fields:
                if field in request.data:
                    setattr(profile, field, request.data[field])
                    changes_made.append(field)
        
        # Save changes
        user.save()
        profile.save()
        
        # Log with timestamp
        self._log_profile_change(user, 'bulk_profile_update', {
            'fields_updated': changes_made,
            'timestamp': timezone.now().isoformat()
        })
        
        return Response({
            'message': 'Profile changes saved successfully',
            'fields_updated': changes_made,
            'timestamp': timezone.now().isoformat()
        }, status=status.HTTP_200_OK)
    
    def _log_profile_change(self, user, action, details=None):
        """Helper method to log profile changes for audit trail"""
        try:
            AuditLog.objects.create(
                user=user,
                action=action,
                resource='profile',
                resource_id=str(user.id),
                details=details or {},
                ip_address=self._get_client_ip() or '0.0.0.0',
                user_agent=self.request.META.get('HTTP_USER_AGENT', '')
            )
        except Exception as e:
            logger.error(f"Failed to log audit trail: {str(e)}")
    
    def _get_client_ip(self):
        """Get client IP address from request"""
        x_forwarded_for = self.request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = self.request.META.get('REMOTE_ADDR')
        return ip
    
    def _flag_critical_updates(self, user, updates):
        """Flag critical medical history updates for dentist review"""
        # This would integrate with the notification system
        # For now, just log it
        logger.info(f"Critical medical updates for user {user.id}: {updates}")
    
    def _send_verification_email(self, user):
        """Send email verification link after email change."""
        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        verification_link = f"{settings.FRONTEND_URL}/verify-email/{uid}/{token}/"
        subject = 'Verify your updated BITE AI email'
        message = f"""
        Hello {user.first_name},

        You updated your email address for BITE AI.

        Please verify your new email by clicking the link below:
        {verification_link}

        If you didn't request this change, please contact support immediately.

        Best regards,
        The BITE AI Team
        """
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
