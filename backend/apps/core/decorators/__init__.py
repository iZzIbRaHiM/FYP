"""
Custom decorators for BITE AI application.
Provides reusable decorators for views, permissions, and utilities.
"""
import functools
import time
import logging
from typing import Any, Callable, Optional
from django.core.cache import cache
from django.http import HttpResponse
from rest_framework.response import Response
from rest_framework import status

from ..exceptions import RateLimitException, PermissionDeniedException

logger = logging.getLogger(__name__)


def timer(func: Callable) -> Callable:
    """
    Decorator to log execution time of a function.
    
    Usage:
        @timer
        def my_function():
            pass
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        execution_time = end_time - start_time
        
        logger.info(
            f"{func.__name__} executed in {execution_time:.4f} seconds"
        )
        return result
    
    return wrapper


def cache_response(timeout: int = 300, key_prefix: Optional[str] = None):
    """
    Decorator to cache function responses.
    
    Args:
        timeout: Cache timeout in seconds (default: 5 minutes)
        key_prefix: Prefix for cache key (default: function name)
    
    Usage:
        @cache_response(timeout=600, key_prefix='user_data')
        def get_user_data(user_id):
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            # Build cache key
            prefix = key_prefix or func.__name__
            cache_key = f"{prefix}:{args}:{kwargs}"
            
            # Try to get from cache
            cached_result = cache.get(cache_key)
            if cached_result is not None:
                logger.debug(f"Cache hit for {cache_key}")
                return cached_result
            
            # Execute function and cache result
            result = func(*args, **kwargs)
            cache.set(cache_key, result, timeout)
            logger.debug(f"Cached result for {cache_key}")
            
            return result
        
        return wrapper
    
    return decorator


def rate_limit(max_requests: int = 100, period: int = 3600, key_func: Optional[Callable] = None):
    """
    Rate limiting decorator for views.
    
    Args:
        max_requests: Maximum number of requests allowed
        period: Time period in seconds
        key_func: Function to generate cache key (default: uses IP address)
    
    Usage:
        @rate_limit(max_requests=10, period=60)
        @api_view(['POST'])
        def login(request):
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(request, *args, **kwargs):
            # Generate cache key
            if key_func:
                cache_key = key_func(request)
            else:
                # Default: use IP address
                ip = get_client_ip(request)
                cache_key = f"rate_limit:{func.__name__}:{ip}"
            
            # Get current count
            current = cache.get(cache_key, 0)
            
            if current >= max_requests:
                logger.warning(f"Rate limit exceeded for {cache_key}")
                raise RateLimitException(
                    detail=f"Rate limit exceeded. Maximum {max_requests} requests per {period} seconds."
                )
            
            # Increment counter
            cache.set(cache_key, current + 1, period)
            
            return func(request, *args, **kwargs)
        
        return wrapper
    
    return decorator


def require_role(*roles: str):
    """
    Decorator to require specific user roles.
    
    Args:
        roles: One or more role names required
    
    Usage:
        @require_role('dentist', 'admin')
        @api_view(['GET'])
        def dentist_only_view(request):
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(request, *args, **kwargs):
            if not hasattr(request, 'user') or not request.user.is_authenticated:
                raise PermissionDeniedException("Authentication required.")
            
            if request.user.role not in roles:
                raise PermissionDeniedException(
                    f"This action requires one of the following roles: {', '.join(roles)}"
                )
            
            return func(request, *args, **kwargs)
        
        return wrapper
    
    return decorator


def log_activity(action: str, resource_type: str):
    """
    Decorator to automatically log user activities.
    
    Args:
        action: Action being performed (e.g., 'create', 'update', 'delete')
        resource_type: Type of resource (e.g., 'appointment', 'user')
    
    Usage:
        @log_activity('create', 'appointment')
        @api_view(['POST'])
        def create_appointment(request):
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(request, *args, **kwargs):
            result = func(request, *args, **kwargs)
            
            # Log activity
            try:
                from apps.audit.models import AuditLog
                
                AuditLog.objects.create(
                    user=request.user if request.user.is_authenticated else None,
                    action=action,
                    resource_type=resource_type,
                    resource_id=kwargs.get('pk'),
                    ip_address=get_client_ip(request),
                    user_agent=request.META.get('HTTP_USER_AGENT', ''),
                )
            except Exception as e:
                logger.error(f"Failed to log activity: {e}")
            
            return result
        
        return wrapper
    
    return decorator


def validate_content_type(*content_types: str):
    """
    Decorator to validate request content type.
    
    Args:
        content_types: Allowed content types
    
    Usage:
        @validate_content_type('application/json')
        @api_view(['POST'])
        def create_resource(request):
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(request, *args, **kwargs):
            content_type = request.META.get('CONTENT_TYPE', '').split(';')[0]
            
            if content_type not in content_types:
                return Response(
                    {
                        'error': {
                            'code': 'invalid_content_type',
                            'message': f'Content-Type must be one of: {", ".join(content_types)}',
                            'status': 415
                        }
                    },
                    status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE
                )
            
            return func(request, *args, **kwargs)
        
        return wrapper
    
    return decorator


def atomic_transaction(func: Callable) -> Callable:
    """
    Decorator to wrap function in database transaction.
    
    Usage:
        @atomic_transaction
        def create_user_with_profile(data):
            pass
    """
    from django.db import transaction
    
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        with transaction.atomic():
            return func(*args, **kwargs)
    
    return wrapper


def retry_on_failure(max_attempts: int = 3, delay: float = 1.0, exceptions: tuple = (Exception,)):
    """
    Decorator to retry function on failure.
    
    Args:
        max_attempts: Maximum number of attempts
        delay: Delay between attempts in seconds
        exceptions: Tuple of exceptions to catch
    
    Usage:
        @retry_on_failure(max_attempts=3, delay=2.0)
        def call_external_api():
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            attempt = 1
            
            while attempt <= max_attempts:
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    if attempt == max_attempts:
                        logger.error(
                            f"{func.__name__} failed after {max_attempts} attempts: {e}"
                        )
                        raise
                    
                    logger.warning(
                        f"{func.__name__} failed (attempt {attempt}/{max_attempts}): {e}. "
                        f"Retrying in {delay} seconds..."
                    )
                    time.sleep(delay)
                    attempt += 1
        
        return wrapper
    
    return decorator


# Helper function
def get_client_ip(request) -> str:
    """
    Get client IP address from request.
    
    Args:
        request: HTTP request object
        
    Returns:
        Client IP address
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip
