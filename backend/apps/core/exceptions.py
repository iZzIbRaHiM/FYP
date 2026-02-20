"""
Custom exception handlers for the BITE AI platform.
Provides consistent error responses and logging.
"""
import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.exceptions import ValidationError

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Custom exception handler that provides consistent error responses.
    """
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)
    
    # Log the exception
    view = context.get('view', None)
    request = context.get('request', None)
    
    if response is None:
        # Handle Django validation errors
        if isinstance(exc, DjangoValidationError):
            response = Response(
                {
                    'error': 'Validation error',
                    'details': exc.message_dict if hasattr(exc, 'message_dict') else str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        else:
            # Log unexpected errors
            logger.error(
                f"Unhandled exception in {view.__class__.__name__ if view else 'Unknown'}: {str(exc)}",
                exc_info=True,
                extra={
                    'request': request,
                    'view': view.__class__.__name__ if view else None,
                }
            )
            response = Response(
                {
                    'error': 'An unexpected error occurred',
                    'message': 'Please try again later or contact support if the issue persists.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    else:
        # Enhance the error response with additional context
        if hasattr(exc, 'detail'):
            response.data = {
                'error': exc.__class__.__name__,
                'message': str(exc.detail),
                'status_code': response.status_code
            }
    
    return response


class APIException(Exception):
    """Base exception class for API errors"""
    status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    default_message = "An error occurred"
    
    def __init__(self, message=None, status_code=None):
        self.message = message or self.default_message
        if status_code:
            self.status_code = status_code
        super().__init__(self.message)


class FileValidationError(APIException):
    """Exception for file validation errors"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_message = "Invalid file"


class ImageQualityError(APIException):
    """Exception for image quality issues"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_message = "Image quality is too low"


class ResourceNotFoundError(APIException):
    """Exception for resource not found"""
    status_code = status.HTTP_404_NOT_FOUND
    default_message = "Resource not found"


class PermissionDeniedError(APIException):
    """Exception for permission denied"""
    status_code = status.HTTP_403_FORBIDDEN
    default_message = "Permission denied"


class RateLimitExceededError(APIException):
    """Exception for rate limit exceeded"""
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_message = "Rate limit exceeded. Please try again later."
