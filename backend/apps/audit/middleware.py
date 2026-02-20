"""
Comprehensive audit middleware for BITE AI.
Logs all API requests and responses for security and compliance.
"""
import json
import logging
from typing import Any, Dict, Optional, Set
from django.utils import timezone
from django.http import HttpRequest, HttpResponse

logger = logging.getLogger(__name__)


class AuditMiddleware:
    """
    Middleware to log all API requests and responses.
    
    Features:
    - Logs all HTTP requests with method, path, user, IP
    - Records response status and duration
    - Sanitizes sensitive data before logging
    - Skips health check and static endpoints
    """
    
    # Sensitive fields to exclude from logging
    SENSITIVE_FIELDS: Set[str] = {
        'password',
        'password_confirm',
        'old_password',
        'new_password',
        'token',
        'access_token',
        'refresh_token',
        'secret',
        'api_key',
        'authorization',
        'csrf_token',
    }
    
    # Paths to exclude from audit logging
    EXCLUDED_PATHS: Set[str] = {
        '/health/',
        '/metrics/',
        '/static/',
        '/media/',
        '/favicon.ico',
    }
    
    def __init__(self, get_response):
        """Initialize middleware."""
        self.get_response = get_response
    
    def __call__(self, request: HttpRequest) -> HttpResponse:
        """Process request and log audit trail."""
        # Skip excluded paths
        if self._should_skip_logging(request):
            return self.get_response(request)
        
        # Record request start time
        start_time = timezone.now()
        
        # Process request
        response = self.get_response(request)
        
        # Calculate duration
        duration = (timezone.now() - start_time).total_seconds()
        
        # Log audit trail
        try:
            self._log_request(request, response, duration)
        except Exception as e:
            logger.error(f"Failed to log audit trail: {e}", exc_info=True)
        
        return response
    
    def _should_skip_logging(self, request: HttpRequest) -> bool:
        """
        Determine if request should be skipped from logging.
        
        Args:
            request: HTTP request object
            
        Returns:
            True if should skip logging
        """
        path = request.path
        return any(path.startswith(excluded) for excluded in self.EXCLUDED_PATHS)
    
    def _log_request(
        self,
        request: HttpRequest,
        response: HttpResponse,
        duration: float
    ) -> None:
        """
        Log request details to audit log.
        
        Args:
            request: HTTP request object
            response: HTTP response object
            duration: Request duration in seconds
        """
        from .models import AuditLog
        
        # Get request body
        request_data = self._get_request_body(request)
        
        # Sanitize sensitive data
        request_data = self._sanitize_data(request_data)
        
        # Create audit log entry
        try:
            AuditLog.objects.create(
                user=request.user if request.user.is_authenticated else None,
                action=request.method,
                resource=request.path,
                ip_address=self._get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:500],
                request_data=request_data,
                response_code=response.status_code,
                duration=duration,
            )
        except Exception as e:
            logger.error(f"Failed to create audit log: {e}", exc_info=True)
    
    def _get_request_body(self, request: HttpRequest) -> Dict[str, Any]:
        """
        Extract request body safely.
        
        Args:
            request: HTTP request object
            
        Returns:
            Request body as dictionary
        """
        try:
            if request.method in ['POST', 'PUT', 'PATCH']:
                if request.content_type == 'application/json':
                    return json.loads(request.body.decode('utf-8'))
                else:
                    return dict(request.POST)
            elif request.method == 'GET':
                return dict(request.GET)
        except Exception as e:
            logger.warning(f"Failed to parse request body: {e}")
            return {}
        
        return {}
    
    def _sanitize_data(self, data: Any) -> Any:
        """
        Recursively sanitize sensitive data.
        
        Args:
            data: Data to sanitize
            
        Returns:
            Sanitized data
        """
        if isinstance(data, dict):
            return {
                key: '***REDACTED***' if key.lower() in self.SENSITIVE_FIELDS
                else self._sanitize_data(value)
                for key, value in data.items()
            }
        elif isinstance(data, (list, tuple)):
            return [self._sanitize_data(item) for item in data]
        else:
            return data
    
    def _get_client_ip(self, request: HttpRequest) -> str:
        """
        Extract client IP address from request.
        
        Args:
            request: HTTP request object
            
        Returns:
            Client IP address
        """
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR', '')
        
        return ip[:45]  # IPv6 max length
