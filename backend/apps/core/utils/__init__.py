"""
Utility functions for BITE AI application.
Provides common helper functions used throughout the codebase.
"""
import hashlib
import secrets
import string
from typing import Any, Dict, List, Optional
from datetime import datetime, timedelta
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


def generate_random_string(length: int = 32, include_punctuation: bool = False) -> str:
    """
    Generate a secure random string.
    
    Args:
        length: Length of the string to generate
        include_punctuation: Whether to include punctuation characters
        
    Returns:
        Random string
    """
    characters = string.ascii_letters + string.digits
    if include_punctuation:
        characters += string.punctuation
    
    return ''.join(secrets.choice(characters) for _ in range(length))


def generate_verification_token() -> str:
    """
    Generate a secure verification token for email confirmation.
    
    Returns:
        Verification token
    """
    return secrets.token_urlsafe(32)


def hash_string(value: str, salt: Optional[str] = None) -> str:
    """
    Create SHA-256 hash of a string.
    
    Args:
        value: String to hash
        salt: Optional salt to add
        
    Returns:
        Hashed string
    """
    if salt:
        value = f"{value}{salt}"
    
    return hashlib.sha256(value.encode()).hexdigest()


def truncate_string(text: str, max_length: int = 100, suffix: str = '...') -> str:
    """
    Truncate a string to a maximum length.
    
    Args:
        text: String to truncate
        max_length: Maximum length
        suffix: Suffix to add if truncated
        
    Returns:
        Truncated string
    """
    if len(text) <= max_length:
        return text
    
    return text[:max_length - len(suffix)] + suffix


def format_phone_number(phone: str) -> str:
    """
    Format phone number to standard format.
    
    Args:
        phone: Phone number to format
        
    Returns:
        Formatted phone number
    """
    # Remove all non-digit characters
    digits = ''.join(filter(str.isdigit, phone))
    
    # Add country code if missing
    if not digits.startswith('92') and len(digits) == 10:
        digits = '92' + digits
    
    # Format as +XX XXXXXXXXXX
    if len(digits) >= 11:
        return f"+{digits[:2]} {digits[2:]}"
    
    return phone


def calculate_age(date_of_birth: datetime.date) -> int:
    """
    Calculate age from date of birth.
    
    Args:
        date_of_birth: Date of birth
        
    Returns:
        Age in years
    """
    today = timezone.now().date()
    age = today.year - date_of_birth.year
    
    # Adjust if birthday hasn't occurred this year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    
    return age


def get_time_ago(timestamp: datetime) -> str:
    """
    Get human-readable time ago string.
    
    Args:
        timestamp: Datetime to compare
        
    Returns:
        Human-readable time string (e.g., "2 hours ago")
    """
    now = timezone.now()
    diff = now - timestamp
    
    seconds = diff.total_seconds()
    
    if seconds < 60:
        return "just now"
    elif seconds < 3600:
        minutes = int(seconds / 60)
        return f"{minutes} minute{'s' if minutes != 1 else ''} ago"
    elif seconds < 86400:
        hours = int(seconds / 3600)
        return f"{hours} hour{'s' if hours != 1 else ''} ago"
    elif seconds < 604800:
        days = int(seconds / 86400)
        return f"{days} day{'s' if days != 1 else ''} ago"
    elif seconds < 2592000:
        weeks = int(seconds / 604800)
        return f"{weeks} week{'s' if weeks != 1 else ''} ago"
    elif seconds < 31536000:
        months = int(seconds / 2592000)
        return f"{months} month{'s' if months != 1 else ''} ago"
    else:
        years = int(seconds / 31536000)
        return f"{years} year{'s' if years != 1 else ''} ago"


def send_notification_email(
    to_email: str,
    subject: str,
    message: str,
    html_message: Optional[str] = None
) -> bool:
    """
    Send notification email to user.
    
    Args:
        to_email: Recipient email address
        subject: Email subject
        message: Plain text message
        html_message: Optional HTML message
        
    Returns:
        True if sent successfully, False otherwise
    """
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[to_email],
            html_message=html_message,
            fail_silently=False,
        )
        logger.info(f"Email sent successfully to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False


def sanitize_filename(filename: str) -> str:
    """
    Sanitize filename to remove potentially dangerous characters.
    
    Args:
        filename: Original filename
        
    Returns:
        Sanitized filename
    """
    # Remove path separators
    filename = filename.replace('/', '_').replace('\\', '_')
    
    # Remove potentially dangerous characters
    dangerous_chars = ['..', '<', '>', ':', '"', '|', '?', '*']
    for char in dangerous_chars:
        filename = filename.replace(char, '')
    
    # Limit length
    name, ext = filename.rsplit('.', 1) if '.' in filename else (filename, '')
    name = truncate_string(name, 100, '')
    
    return f"{name}.{ext}" if ext else name


def chunk_list(lst: List[Any], chunk_size: int) -> List[List[Any]]:
    """
    Split list into chunks of specified size.
    
    Args:
        lst: List to split
        chunk_size: Size of each chunk
        
    Returns:
        List of chunks
    """
    return [lst[i:i + chunk_size] for i in range(0, len(lst), chunk_size)]


def merge_dicts(*dicts: Dict[str, Any]) -> Dict[str, Any]:
    """
    Merge multiple dictionaries.
    
    Args:
        dicts: Dictionaries to merge
        
    Returns:
        Merged dictionary
    """
    result = {}
    for d in dicts:
        result.update(d)
    return result


def safe_get(dictionary: Dict[str, Any], *keys: str, default: Any = None) -> Any:
    """
    Safely get nested dictionary value.
    
    Args:
        dictionary: Dictionary to search
        keys: Nested keys to traverse
        default: Default value if key not found
        
    Returns:
        Value or default
    
    Example:
        safe_get({'a': {'b': {'c': 1}}}, 'a', 'b', 'c')  # Returns 1
        safe_get({'a': {}}, 'a', 'b', 'c', default=0)  # Returns 0
    """
    current = dictionary
    
    for key in keys:
        if not isinstance(current, dict):
            return default
        current = current.get(key)
        if current is None:
            return default
    
    return current


def get_client_ip(request) -> str:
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
    
    return ip


def format_bytes(bytes_size: int) -> str:
    """
    Format bytes to human-readable size.
    
    Args:
        bytes_size: Size in bytes
        
    Returns:
        Formatted string (e.g., "1.5 MB")
    """
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if bytes_size < 1024.0:
            return f"{bytes_size:.2f} {unit}"
        bytes_size /= 1024.0
    
    return f"{bytes_size:.2f} PB"


def paginate_queryset(queryset, page: int = 1, page_size: int = 20):
    """
    Manually paginate a queryset.
    
    Args:
        queryset: Django queryset
        page: Page number (1-indexed)
        page_size: Items per page
        
    Returns:
        Tuple of (paginated_items, total_count, total_pages)
    """
    total_count = queryset.count()
    total_pages = (total_count + page_size - 1) // page_size
    
    start = (page - 1) * page_size
    end = start + page_size
    
    items = queryset[start:end]
    
    return items, total_count, total_pages


def build_absolute_url(request, path: str) -> str:
    """
    Build absolute URL from request and path.
    
    Args:
        request: HTTP request object
        path: Relative path
        
    Returns:
        Absolute URL
    """
    return request.build_absolute_uri(path)


def is_business_hours(dt: Optional[datetime] = None) -> bool:
    """
    Check if datetime is within business hours (9 AM - 6 PM, Mon-Fri).
    
    Args:
        dt: Datetime to check (defaults to now)
        
    Returns:
        True if within business hours
    """
    if dt is None:
        dt = timezone.now()
    
    # Check if weekend
    if dt.weekday() >= 5:  # Saturday = 5, Sunday = 6
        return False
    
    # Check if within 9 AM - 6 PM
    hour = dt.hour
    return 9 <= hour < 18
