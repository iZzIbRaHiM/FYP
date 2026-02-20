"""
Custom exceptions for BITE AI application.
Provides a hierarchy of exceptions for better error handling and API responses.
"""
from rest_framework.exceptions import APIException
from rest_framework import status
from typing import Any, Dict, Optional


class BiteAIException(APIException):
    """Base exception for all BITE AI custom exceptions."""
    
    status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    default_detail = 'An error occurred in the application.'
    default_code = 'bite_ai_error'


class BusinessLogicError(BiteAIException):
    """
    Exception raised when business logic rules are violated.
    
    Examples:
    - Attempting to book an appointment in the past
    - Scheduling conflicting appointments
    - Invalid state transitions
    """
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'Business logic error occurred.'
    default_code = 'business_logic_error'


class ResourceNotFoundException(BiteAIException):
    """
    Exception raised when a requested resource is not found.
    
    Examples:
    - User not found
    - Appointment not found
    - Image not found
    """
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = 'The requested resource was not found.'
    default_code = 'resource_not_found'


class PermissionDeniedException(BiteAIException):
    """
    Exception raised when user doesn't have permission for an action.
    
    Examples:
    - Patient trying to access another patient's data
    - Non-dentist trying to mark appointment as completed
    """
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = 'You do not have permission to perform this action.'
    default_code = 'permission_denied'


class ValidationException(BiteAIException):
    """
    Exception raised when data validation fails.
    
    Examples:
    - Invalid email format
    - Password doesn't meet requirements
    - Required field missing
    """
    status_code = status.HTTP_422_UNPROCESSABLE_ENTITY
    default_detail = 'Validation failed for the provided data.'
    default_code = 'validation_error'
    
    def __init__(
        self,
        detail: Optional[Any] = None,
        code: Optional[str] = None,
        errors: Optional[Dict[str, Any]] = None
    ):
        """
        Initialize validation exception with optional errors dict.
        
        Args:
            detail: Error detail message
            code: Error code
            errors: Dictionary of field-level validation errors
        """
        super().__init__(detail, code)
        self.errors = errors or {}


class ConflictException(BiteAIException):
    """
    Exception raised when there's a conflict with existing data.
    
    Examples:
    - Email already exists
    - Duplicate appointment time slot
    - Username taken
    """
    status_code = status.HTTP_409_CONFLICT
    default_detail = 'The request conflicts with existing data.'
    default_code = 'conflict'


class ServiceUnavailableException(BiteAIException):
    """
    Exception raised when a required service is unavailable.
    
    Examples:
    - Database connection failed
    - External API unavailable
    - ML model service down
    """
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = 'The service is temporarily unavailable.'
    default_code = 'service_unavailable'


class RateLimitException(BiteAIException):
    """
    Exception raised when rate limit is exceeded.
    
    Examples:
    - Too many login attempts
    - Too many API requests
    """
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_detail = 'Rate limit exceeded. Please try again later.'
    default_code = 'rate_limit_exceeded'


class InvalidFileException(BiteAIException):
    """
    Exception raised when uploaded file is invalid.
    
    Examples:
    - File too large
    - Invalid file type
    - Corrupted image
    """
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'The uploaded file is invalid.'
    default_code = 'invalid_file'


class AuthenticationException(BiteAIException):
    """
    Exception raised for authentication errors.
    
    Examples:
    - Invalid credentials
    - Expired token
    - Token not found
    """
    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = 'Authentication failed.'
    default_code = 'authentication_failed'


class EmailVerificationException(BiteAIException):
    """
    Exception raised for email verification errors.
    
    Examples:
    - Email not verified
    - Invalid verification token
    - Verification token expired
    """
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'Email verification required or failed.'
    default_code = 'email_verification_error'


class AppointmentException(BiteAIException):
    """
    Exception raised for appointment-related errors.
    
    Examples:
    - Time slot unavailable
    - Cannot cancel past appointment
    - Invalid appointment status transition
    """
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'Appointment operation failed.'
    default_code = 'appointment_error'


class DiagnosisException(BiteAIException):
    """
    Exception raised for diagnosis-related errors.
    
    Examples:
    - ML model prediction failed
    - Invalid image for diagnosis
    - Diagnosis already exists
    """
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'Diagnosis operation failed.'
    default_code = 'diagnosis_error'


class PaymentException(BiteAIException):
    """
    Exception raised for payment-related errors.
    
    Examples:
    - Payment processing failed
    - Invalid payment method
    - Insufficient funds
    """
    status_code = status.HTTP_402_PAYMENT_REQUIRED
    default_detail = 'Payment processing failed.'
    default_code = 'payment_error'


# Exception handler for DRF
def custom_exception_handler(exc, context):
    """
    Custom exception handler for Django REST Framework.
    
    Provides consistent error response format across the API.
    
    Args:
        exc: The exception instance
        context: Context dict containing view, request, etc.
        
    Returns:
        Response object with formatted error
    """
    from rest_framework.views import exception_handler
    from rest_framework.response import Response
    
    # Call DRF's default exception handler first
    response = exception_handler(exc, context)
    
    # If DRF handled it, format our way
    if response is not None:
        error_response = {
            'error': {
                'code': getattr(exc, 'default_code', 'error'),
                'message': str(exc.detail) if hasattr(exc, 'detail') else str(exc),
                'status': response.status_code,
            }
        }
        
        # Add validation errors if present
        if isinstance(exc, ValidationException) and hasattr(exc, 'errors'):
            error_response['error']['errors'] = exc.errors
        
        # Add field-level errors from DRF serializers
        if isinstance(response.data, dict) and not isinstance(response.data.get('detail'), str):
            error_response['error']['errors'] = response.data
        
        response.data = error_response
    
    return response
