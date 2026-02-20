"""
Custom validators for BITE AI application.
Provides reusable validation logic for models and serializers.
"""
import re
import html
from typing import Any, List, Optional
from django.core.exceptions import ValidationError
from django.core.validators import EmailValidator as DjangoEmailValidator
from django.utils.deconstruct import deconstructible
from datetime import date, datetime


class PasswordValidator:
    """
    Static password validator utility class.
    Provides password validation with comprehensive security checks.
    """
    
    @staticmethod
    def validate(password: str) -> None:
        """
        Validate password meets security requirements.
        
        Args:
            password: Password string to validate
            
        Raises:
            ValidationError: If password doesn't meet requirements
        """
        errors = []
        
        if len(password) < 8:
            errors.append('Password must be at least 8 characters long.')
        
        if not re.search(r'[A-Z]', password):
            errors.append('Password must contain at least one uppercase letter.')
        
        if not re.search(r'[a-z]', password):
            errors.append('Password must contain at least one lowercase letter.')
        
        if not re.search(r'\d', password):
            errors.append('Password must contain at least one digit.')
        
        if not re.search(r'[@$!%*?&]', password):
            errors.append('Password must contain at least one special character (@$!%*?&).')
        
        if errors:
            raise ValidationError(errors, code='password_too_weak')


class InputSanitizer:
    """
    Static input sanitizer utility class.
    Provides methods to sanitize user input to prevent XSS and injection attacks.
    """
    
    @staticmethod
    def sanitize_string(value: str, max_length: Optional[int] = None) -> str:
        """
        Sanitize a string input by escaping HTML and trimming.
        
        Args:
            value: Input string to sanitize
            max_length: Optional maximum length to truncate
            
        Returns:
            Sanitized string
        """
        if not value:
            return ''
        
        # Remove leading/trailing whitespace
        sanitized = value.strip()
        
        # Escape HTML characters
        sanitized = html.escape(sanitized)
        
        # Truncate if max_length specified
        if max_length and len(sanitized) > max_length:
            sanitized = sanitized[:max_length]
        
        return sanitized
    
    @staticmethod
    def sanitize_email(value: str) -> str:
        """
        Sanitize an email address.
        
        Args:
            value: Email address to sanitize
            
        Returns:
            Sanitized lowercase email
        """
        if not value:
            return ''
        
        # Convert to lowercase and strip whitespace
        sanitized = value.strip().lower()
        
        # Basic email format validation
        email_regex = re.compile(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
        if not email_regex.match(sanitized):
            raise ValidationError('Invalid email format', code='invalid_email')
        
        return sanitized
    
    @staticmethod
    def sanitize_phone(value: str) -> str:
        """
        Sanitize a phone number by removing non-numeric characters except + at start.
        
        Args:
            value: Phone number to sanitize
            
        Returns:
            Sanitized phone number
        """
        if not value:
            return ''
        
        # Keep only digits and + at the start
        sanitized = value.strip()
        if sanitized.startswith('+'):
            sanitized = '+' + re.sub(r'\D', '', sanitized[1:])
        else:
            sanitized = re.sub(r'\D', '', sanitized)
        
        return sanitized


class FileValidator:
    """
    Static file validator utility class.
    Provides methods to validate uploaded files.
    """
    
    ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp']
    MAX_IMAGE_SIZE_MB = 10
    
    @staticmethod
    def validate_image_file(file) -> None:
        """
        Validate an uploaded image file.
        
        Args:
            file: Django UploadedFile object
            
        Raises:
            ValidationError: If file is invalid
        """
        errors = []
        
        # Check file extension
        if hasattr(file, 'name'):
            ext = file.name.split('.')[-1].lower() if '.' in file.name else ''
            if ext not in FileValidator.ALLOWED_IMAGE_EXTENSIONS:
                errors.append(
                    f'Invalid file extension. Allowed: {", ".join(FileValidator.ALLOWED_IMAGE_EXTENSIONS)}'
                )
        
        # Check file size
        if hasattr(file, 'size'):
            max_size_bytes = FileValidator.MAX_IMAGE_SIZE_MB * 1024 * 1024
            if file.size > max_size_bytes:
                errors.append(
                    f'File size must not exceed {FileValidator.MAX_IMAGE_SIZE_MB}MB. '
                    f'Current size: {file.size / (1024 * 1024):.2f}MB'
                )
        
        if errors:
            raise ValidationError(errors, code='invalid_file')
    
    @staticmethod
    def validate_file_type(file, allowed_types: List[str]) -> None:
        """
        Validate file type against allowed types.
        
        Args:
            file: Django UploadedFile object
            allowed_types: List of allowed MIME types
            
        Raises:
            ValidationError: If file type not allowed
        """
        if hasattr(file, 'content_type'):
            if file.content_type not in allowed_types:
                raise ValidationError(
                    f'File type not allowed. Allowed types: {", ".join(allowed_types)}',
                    code='invalid_file_type'
                )


@deconstructible
class PhoneNumberValidator:
    """
    Validator for phone numbers.
    Supports international format with country code.
    """
    
    phone_regex = re.compile(r'^\+?1?\d{9,15}$')
    message = 'Phone number must be entered in the format: "+999999999". Up to 15 digits allowed.'
    code = 'invalid_phone_number'
    
    def __call__(self, value: str) -> None:
        """Validate phone number format."""
        if not self.phone_regex.match(value):
            raise ValidationError(self.message, code=self.code)


@deconstructible
class PasswordStrengthValidator:
    """
    Validator for password strength.
    Ensures passwords meet security requirements.
    """
    
    min_length = 8
    require_uppercase = True
    require_lowercase = True
    require_digit = True
    require_special = True
    
    special_characters = r'[@$!%*?&]'
    
    def __init__(
        self,
        min_length: int = 8,
        require_uppercase: bool = True,
        require_lowercase: bool = True,
        require_digit: bool = True,
        require_special: bool = True
    ):
        """
        Initialize password validator with requirements.
        
        Args:
            min_length: Minimum password length
            require_uppercase: Require at least one uppercase letter
            require_lowercase: Require at least one lowercase letter
            require_digit: Require at least one digit
            require_special: Require at least one special character
        """
        self.min_length = min_length
        self.require_uppercase = require_uppercase
        self.require_lowercase = require_lowercase
        self.require_digit = require_digit
        self.require_special = require_special
    
    def __call__(self, value: str) -> None:
        """Validate password strength."""
        errors = []
        
        if len(value) < self.min_length:
            errors.append(f'Password must be at least {self.min_length} characters long.')
        
        if self.require_uppercase and not re.search(r'[A-Z]', value):
            errors.append('Password must contain at least one uppercase letter.')
        
        if self.require_lowercase and not re.search(r'[a-Z]', value):
            errors.append('Password must contain at least one lowercase letter.')
        
        if self.require_digit and not re.search(r'\d', value):
            errors.append('Password must contain at least one digit.')
        
        if self.require_special and not re.search(self.special_characters, value):
            errors.append('Password must contain at least one special character (@$!%*?&).')
        
        if errors:
            raise ValidationError(errors, code='password_too_weak')


@deconstructible
class FileSizeValidator:
    """
    Validator for file upload size.
    """
    
    def __init__(self, max_size_mb: int = 10):
        """
        Initialize file size validator.
        
        Args:
            max_size_mb: Maximum file size in megabytes
        """
        self.max_size_mb = max_size_mb
        self.max_size_bytes = max_size_mb * 1024 * 1024
    
    def __call__(self, value: Any) -> None:
        """Validate file size."""
        if value.size > self.max_size_bytes:
            raise ValidationError(
                f'File size must not exceed {self.max_size_mb}MB. Current size: {value.size / (1024 * 1024):.2f}MB',
                code='file_too_large'
            )


@deconstructible
class FileExtensionValidator:
    """
    Validator for file extensions.
    """
    
    def __init__(self, allowed_extensions: List[str]):
        """
        Initialize file extension validator.
        
        Args:
            allowed_extensions: List of allowed file extensions (e.g., ['jpg', 'png'])
        """
        self.allowed_extensions = [ext.lower() for ext in allowed_extensions]
    
    def __call__(self, value: Any) -> None:
        """Validate file extension."""
        ext = value.name.split('.')[-1].lower() if '.' in value.name else ''
        
        if ext not in self.allowed_extensions:
            raise ValidationError(
                f'File extension "{ext}" is not allowed. Allowed extensions: {", ".join(self.allowed_extensions)}',
                code='invalid_extension'
            )


@deconstructible
class DateNotInPastValidator:
    """
    Validator to ensure a date is not in the past.
    """
    
    message = 'Date cannot be in the past.'
    code = 'date_in_past'
    
    def __call__(self, value: date) -> None:
        """Validate date is not in the past."""
        today = date.today()
        if value < today:
            raise ValidationError(self.message, code=self.code)


@deconstructible
class DateNotInFutureValidator:
    """
    Validator to ensure a date is not in the future.
    """
    
    message = 'Date cannot be in the future.'
    code = 'date_in_future'
    
    def __call__(self, value: date) -> None:
        """Validate date is not in the future."""
        today = date.today()
        if value > today:
            raise ValidationError(self.message, code=self.code)


@deconstructible
class AgeRangeValidator:
    """
    Validator for age based on date of birth.
    """
    
    def __init__(self, min_age: int = 0, max_age: Optional[int] = None):
        """
        Initialize age validator.
        
        Args:
            min_age: Minimum age allowed
            max_age: Maximum age allowed (None for no limit)
        """
        self.min_age = min_age
        self.max_age = max_age
    
    def __call__(self, value: date) -> None:
        """Validate age from date of birth."""
        today = date.today()
        age = today.year - value.year - ((today.month, today.day) < (value.month, value.day))
        
        if age < self.min_age:
            raise ValidationError(
                f'Age must be at least {self.min_age} years.',
                code='age_too_young'
            )
        
        if self.max_age and age > self.max_age:
            raise ValidationError(
                f'Age must not exceed {self.max_age} years.',
                code='age_too_old'
            )


@deconstructible
class UsernameValidator:
    """
    Validator for usernames.
    Allows alphanumeric characters, underscores, and hyphens.
    """
    
    username_regex = re.compile(r'^[a-zA-Z0-9_-]{3,30}$')
    message = 'Username must be 3-30 characters long and contain only letters, numbers, underscores, and hyphens.'
    code = 'invalid_username'
    
    def __call__(self, value: str) -> None:
        """Validate username format."""
        if not self.username_regex.match(value):
            raise ValidationError(self.message, code=self.code)


# Convenience function to validate multiple rules
def validate_all(value: Any, validators: List[Any]) -> None:
    """
    Run multiple validators on a value.
    
    Args:
        value: Value to validate
        validators: List of validator callables
        
    Raises:
        ValidationError: If any validator fails
    """
    errors = []
    
    for validator in validators:
        try:
            validator(value)
        except ValidationError as e:
            errors.extend(e.messages if hasattr(e, 'messages') else [str(e)])
    
    if errors:
        raise ValidationError(errors)


# Convenience wrappers expected by tests

def validate_password(password: str) -> None:
    """Validate password using PasswordValidator utility."""
    PasswordValidator.validate(password)


def validate_uploaded_file(file) -> None:
    """Validate uploaded image file using FileValidator utility."""
    FileValidator.validate_image_file(file)
