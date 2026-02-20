"""
Enhanced authentication views with security features.
"""
import logging
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from django.utils import timezone
from django.conf import settings

from apps.core.throttling import LoginRateThrottle, AccountLockout
from apps.core.validators import InputSanitizer
from apps.audit.models import AuditLog

User = get_user_model()
logger = logging.getLogger(__name__)


class SecureLoginView(APIView):
    """
    Secure login endpoint with rate limiting and account lockout.
    
    POST /api/accounts/login/
    {
        "email": "user@example.com",
        "password": "password123"
    }
    """
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]
    
    def post(self, request: Request) -> Response:
        """Authenticate user and return JWT tokens."""
        try:
            # Sanitize inputs
            email = InputSanitizer.sanitize_email(request.data.get('email', ''))
            password = request.data.get('password', '')
            
            if not email or not password:
                return Response(
                    {'error': 'Email and password are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check if account is locked out
            is_locked, attempt_count = AccountLockout.is_locked_out(email)
            if is_locked:
                logger.warning(f"Login attempt for locked account: {email}")
                return Response(
                    {
                        'error': 'Account is temporarily locked due to too many failed login attempts.',
                        'message': 'Please try again in 1 hour or contact support.'
                    },
                    status=status.HTTP_429_TOO_MANY_REQUESTS
                )
            
            # Authenticate user (ModelBackend uses username= for lookup; our USERNAME_FIELD is email)
            user = authenticate(request, username=email, password=password)
            
            if user is None:
                # Record failed attempt
                attempt_count = AccountLockout.record_failed_attempt(
                    email,
                    ip_address=self.get_client_ip(request)
                )
                remaining = AccountLockout.get_remaining_attempts(email)
                
                logger.warning(f"Failed login attempt for {email} ({attempt_count} attempts)")
                error_message = 'Invalid email or password'
                if remaining <= 2:
                    error_message += f'. You have {remaining} attempts remaining before account lockout.'
                
                return Response(
                    {'error': error_message},
                    status=status.HTTP_401_UNAUTHORIZED
                )
            
            # Check if user is active
            if not user.is_active:
                logger.warning(f"Login attempt for inactive account: {email}")
                return Response(
                    {'error': 'This account has been deactivated. Please contact support.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Generate tokens
            refresh = RefreshToken.for_user(user)
            access_token = str(refresh.access_token)
            refresh_token = str(refresh)
            
            # Clear failed attempts on successful login
            AccountLockout.record_successful_attempt(email)
            
            # Update last login
            user.last_login = timezone.now()
            user.save(update_fields=['last_login'])
            
            # Log successful login
            logger.info(f"Successful login: {email} (ID: {user.id})")
            try:
                AuditLog.objects.create(
                    user=user,
                    action='LOGIN_SUCCESS',
                    resource='auth',
                    details='User logged in successfully',
                    ip_address=self.get_client_ip(request),
                    user_agent=request.META.get('HTTP_USER_AGENT', '') or ''
                )
            except Exception as audit_err:
                logger.warning(f"Audit log create failed: {audit_err}")
            
            # Prepare response
            response_data = {
                'access': access_token,
                'refresh': refresh_token,
                'user': {
                    'id': str(user.id),
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'role': user.role,
                    'is_verified': getattr(user, 'is_verified', False)
                }
            }
            
            response = Response(response_data, status=status.HTTP_200_OK)
            
            # Set httpOnly cookies for better security (optional)
            if hasattr(settings, 'USE_HTTP_ONLY_COOKIES') and settings.USE_HTTP_ONLY_COOKIES:
                response.set_cookie(
                    key='access_token',
                    value=access_token,
                    httponly=True,
                    secure=not settings.DEBUG,  # HTTPS only in production
                    samesite='Strict',
                    max_age=3600  # 1 hour
                )
                response.set_cookie(
                    key='refresh_token',
                    value=refresh_token,
                    httponly=True,
                    secure=not settings.DEBUG,
                    samesite='Strict',
                    max_age=86400 * 7  # 7 days
                )
            
            return response
        
        except Exception as e:
            logger.error(f"Unexpected error during login: {str(e)}", exc_info=True)
            return Response(
                {'error': 'An unexpected error occurred. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        """Get client IP address from request."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class SecureLogoutView(APIView):
    """
    Secure logout endpoint that blacklists refresh token.
    
    POST /api/accounts/logout/
    {
        "refresh": "refresh_token"
    }
    """
    def post(self, request: Request) -> Response:
        """Logout user and blacklist refresh token."""
        try:
            refresh_token = request.data.get('refresh')
            
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            
            # Log logout
            if request.user.is_authenticated:
                logger.info(f"User logged out: {request.user.email}")
                try:
                    AuditLog.objects.create(
                        user=request.user,
                        action='LOGOUT',
                        resource='auth',
                        details='User logged out',
                        ip_address=self.get_client_ip(request),
                        user_agent=request.META.get('HTTP_USER_AGENT', '') or ''
                    )
                except Exception:
                    pass
            
            response = Response(
                {'message': 'Logged out successfully'},
                status=status.HTTP_200_OK
            )
            
            # Clear cookies if used
            response.delete_cookie('access_token')
            response.delete_cookie('refresh_token')
            
            return response
        
        except Exception as e:
            logger.error(f"Error during logout: {str(e)}")
            return Response(
                {'error': 'An error occurred during logout'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        """Get client IP address from request."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
