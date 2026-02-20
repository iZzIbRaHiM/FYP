"""
Views for the accounts app.
Handles user authentication, registration, and profile management.
"""
import logging
from typing import Any, TYPE_CHECKING
from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.exceptions import ValidationError
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth.tokens import default_token_generator

from .models import UserProfile, UserSettings
from .serializers import (
    UserSerializer,
    UserRegistrationSerializer,
    UserProfileSerializer,
    UserProfileUpdateSerializer,
    ChangePasswordSerializer,
    UserSettingsSerializer,
)
from apps.core.throttling import (
    LoginRateThrottle, 
    RegisterRateThrottle
)
from apps.core.validators import PasswordValidator, InputSanitizer
from apps.core.permissions import IsAdminUser

User = get_user_model()
logger = logging.getLogger(__name__)

if TYPE_CHECKING:
    from .models import User as UserType


class RegisterView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    
    POST /api/accounts/register/
    {
        "email": "user@example.com",
        "first_name": "John",
        "last_name": "Doe",
        "role": "PATIENT",
        "password": "SecurePassword123!",
        "password_confirm": "SecurePassword123!"
    }
    """
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RegisterRateThrottle]
    
    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Create a new user and send verification email."""
        try:
            # Sanitize inputs
            email = InputSanitizer.sanitize_email(request.data.get('email', ''))
            first_name = InputSanitizer.sanitize_string(request.data.get('first_name', ''), max_length=150)
            last_name = InputSanitizer.sanitize_string(request.data.get('last_name', ''), max_length=150)
            password = request.data.get('password', '')
            
            # Validate password strength
            PasswordValidator.validate(password)
            
            # Check if email already exists
            if User.objects.filter(email=email).exists():
                raise ValidationError("An account with this email already exists.")
            
            # Create user
            serializer = self.get_serializer(data={
                **request.data,
                'email': email,
                'first_name': first_name,
                'last_name': last_name
            })
            serializer.is_valid(raise_exception=True)
            user = serializer.save()
            
            # Send verification email (do not fail registration if email fails)
            try:
                self.send_verification_email(user)
            except Exception as e:
                logger.error(f"Failed to send verification email to {email}: {str(e)}")
            
            logger.info(f"New user registered: {email} (ID: {user.id})")
            
            # Ensure profile exists (signal may not have run in same request in some setups)
            UserProfile.objects.get_or_create(user=user, defaults={})
            return Response(
                {
                    'message': 'Registration successful. Please check your email to verify your account.',
                    'user': UserSerializer(user).data,
                },
                status=status.HTTP_201_CREATED
            )
        
        except ValidationError as e:
            logger.warning(f"Registration validation failed: {str(e)}")
            raise
        except Exception as e:
            logger.error(f"Unexpected error during registration: {str(e)}", exc_info=True)
            return Response(
                {'error': 'An unexpected error occurred during registration. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def send_verification_email(self, user: 'UserType') -> None:
        """Send email verification link to user."""
        token = default_token_generator.make_token(user)
        # user.pk is UUID; force_bytes needs str for non-string types
        uid = urlsafe_base64_encode(force_bytes(str(user.pk)))
        
        verification_link = f"{settings.FRONTEND_URL}/verify-email/{uid}/{token}/"
        
        subject = 'Verify your BITE AI account'
        message = f"""
        Hello {user.first_name},
        
        Thank you for registering with BITE AI!
        
        Please click the link below to verify your email address:
        {verification_link}
        
        If you didn't create this account, please ignore this email.
        
        Best regards,
        The BITE AI Team
        """
        
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )


class VerifyEmailView(APIView):
    """
    API endpoint for email verification.
    
    POST /api/accounts/verify-email/
    {
        "uid": "encoded_user_id",
        "token": "verification_token"
    }
    """
    permission_classes = [permissions.AllowAny]
    
    def post(self, request: Request) -> Response:
        """Verify user email address."""
        uid = request.data.get('uid')
        token = request.data.get('token')
        
        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {'error': 'Invalid verification link.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not default_token_generator.check_token(user, token):
            return Response(
                {'error': 'Invalid or expired verification link.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Use the correct flag on the model
        user.is_verified = True
        user.save()
        
        return Response(
            {'message': 'Email verified successfully.'},
            status=status.HTTP_200_OK
        )


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for viewing and updating user profile.
    
    GET /api/accounts/profile/
    PUT/PATCH /api/accounts/profile/
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileUpdateSerializer
    
    def get_object(self) -> UserProfile:
        """Get the current user's profile."""
        profile, created = UserProfile.objects.get_or_create(user=self.request.user)
        return profile
    
    def retrieve(self, request, *args, **kwargs):
        """Return combined user and profile data."""
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class ChangePasswordView(APIView):
    """
    API endpoint for changing password.
    
    POST /api/accounts/change-password/
    {
        "old_password": "OldPassword123!",
        "new_password": "NewPassword123!",
        "new_password_confirm": "NewPassword123!"
    }
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request: Request) -> Response:
        """Change user password."""
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        
        # Check old password
        if not user.check_password(serializer.validated_data['old_password']):
            return Response(
                {'old_password': 'Incorrect password.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Set new password
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        
        return Response(
            {'message': 'Password changed successfully.'},
            status=status.HTTP_200_OK
        )


class LogoutView(APIView):
    """
    API endpoint for user logout.
    
    POST /api/accounts/logout/
    {
        "refresh_token": "your_refresh_token"
    }
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request: Request) -> Response:
        """Blacklist the refresh token."""
        try:
            refresh_token = request.data.get('refresh_token')
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            return Response(
                {'message': 'Logout successful.'},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {'error': 'Invalid token.'},
                status=status.HTTP_400_BAD_REQUEST
            )


class UserListView(generics.ListAPIView):
    """
    API endpoint for listing users (mainly for getting dentists).
    
    GET /api/accounts/users/
    GET /api/accounts/users/?role=dentist
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Filter users based on query parameters and permissions. Admins see all users (all patients)."""
        qs = User.objects.all()
        role = self.request.query_params.get('role')
        search = self.request.query_params.get('search')
        status_filter = self.request.query_params.get('status')  # active | inactive | all

        if role:
            qs = qs.filter(role__iexact=role)

        requester_role = (self.request.user.role or '').lower() if self.request.user and self.request.user.is_authenticated else ''
        # Admins see all users (all patients); non-admins see only active users
        if requester_role != 'admin':
            qs = qs.filter(is_active=True)
        else:
            if status_filter == 'active':
                qs = qs.filter(is_active=True)
            elif status_filter == 'inactive':
                qs = qs.filter(is_active=False)
            # 'all' returns all
        
        if search:
            from django.db.models import Q
            qs = qs.filter(
                Q(email__icontains=search) |
                Q(username__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
        
        return qs.order_by('first_name', 'last_name')


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for viewing/updating/deleting a user.
    
    GET /api/accounts/users/{id}/
    PATCH /api/accounts/users/{id}/
    DELETE /api/accounts/users/{id}/
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Filter queryset based on user role."""
        user = self.request.user
        user_role = (user.role or '').lower()
        
        if user_role == 'admin':
            return User.objects.all()
        if user_role == 'dentist':
            return User.objects.filter(role='patient')
        return User.objects.filter(id=user.id)
    
    def update(self, request, *args, **kwargs):
        # Only admins can update arbitrary users
        if (request.user.role or '').lower() != 'admin':
            return Response({'error': 'Only admins can update users.'}, status=status.HTTP_403_FORBIDDEN)
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        # Only admins can delete users
        if (request.user.role or '').lower() != 'admin':
            return Response({'error': 'Only admins can delete users.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def current_user(request: Request) -> Response:
    """
    Get current authenticated user details.
    
    GET /api/accounts/me/
    """
    serializer = UserSerializer(request.user)
    return Response(serializer.data)


class SettingsView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for viewing and updating user settings.
    
    GET /api/accounts/settings/
    PUT/PATCH /api/accounts/settings/
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSettingsSerializer
    
    def get_object(self) -> UserSettings:
        """Get or create the current user's settings."""
        settings, created = UserSettings.objects.get_or_create(user=self.request.user)
        return settings
