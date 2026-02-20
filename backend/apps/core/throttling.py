"""
Custom throttling classes for BITE AI platform.
Provides a named throttle usable via REST_FRAMEWORK settings.
"""
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle


class APICallRateThrottle(UserRateThrottle):
    """Default user-based throttle for authenticated endpoints.
    Rate is configured via DEFAULT_THROTTLE_RATES['api'] in settings.
    """
    scope = 'api'


class StrictLoginRateThrottle(UserRateThrottle):
    """Stricter throttle for login endpoints.
    Uses DEFAULT_THROTTLE_RATES['strict_login'].
    """
    scope = 'strict_login'


class LoginRateThrottle(UserRateThrottle):
    """Standard throttle for login endpoints.
    Uses DEFAULT_THROTTLE_RATES['login'].
    """
    scope = 'login'


class AccountLockout(UserRateThrottle):
    """Aggressive throttle for account lockout scenarios.
    Configure e.g., DEFAULT_THROTTLE_RATES['account_lockout'] = '3/hour'.
    """
    scope = 'account_lockout'


class RegisterRateThrottle(AnonRateThrottle):
    """Throttle for registration endpoints.
    Uses DEFAULT_THROTTLE_RATES['register'].
    """
    scope = 'register'


class UploadRateThrottle(UserRateThrottle):
    """Throttle for heavy upload endpoints.
    Uses DEFAULT_THROTTLE_RATES['upload'].
    """
    scope = 'upload'
