"""
Validation utilities for the BITE AI platform.
"""
import os
import magic
from PIL import Image
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from rest_framework.exceptions import ValidationError as DRFValidationError


class FileValidator:
    """Validates uploaded files"""
    
    ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'bmp', 'tiff', 'dcm']
    ALLOWED_IMAGE_MIMES = [
        'image/jpeg',
        'image/png',
        'image/bmp',
        'image/tiff',
        'image/x-ms-bmp',
        'application/dicom'
    ]
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
    MIN_FILE_SIZE = 1024  # 1KB
    
    @staticmethod
    def _is_dicom(file) -> bool:
        """Lightweight DICOM detection by magic or DICM preamble."""
        try:
            # Try mime via magic
            file.seek(0)
            mime = magic.from_buffer(file.read(2048), mime=True)
            file.seek(0)
            if mime == 'application/dicom':
                return True
        except Exception:
            pass
        try:
            file.seek(0)
            header = file.read(132)
            file.seek(0)
            # 128-byte preamble + 'DICM'
            return len(header) >= 132 and header[128:132] == b'DICM'
        except Exception:
            return False
    
    @staticmethod
    def validate_file_extension(file, allowed_extensions=None):
        """Validate file extension"""
        if allowed_extensions is None:
            allowed_extensions = FileValidator.ALLOWED_IMAGE_EXTENSIONS
        
        ext = os.path.splitext(file.name)[1][1:].lower()
        if ext not in allowed_extensions:
            raise DRFValidationError(
                f"Invalid file extension '.{ext}'. Allowed extensions: {', '.join(allowed_extensions)}"
            )
        return True
    
    @staticmethod
    def validate_file_size(file, max_size=None, min_size=None):
        """Validate file size"""
        max_size = max_size or FileValidator.MAX_FILE_SIZE
        min_size = min_size or FileValidator.MIN_FILE_SIZE
        
        file_size = file.size
        
        if file_size > max_size:
            raise DRFValidationError(
                f"File size ({file_size / 1024 / 1024:.2f}MB) exceeds maximum allowed size ({max_size / 1024 / 1024:.2f}MB)"
            )
        
        if file_size < min_size:
            raise DRFValidationError(
                f"File size ({file_size}bytes) is below minimum required size ({min_size}bytes)"
            )
        
        return True
    
    @staticmethod
    def validate_file_mime_type(file, allowed_mimes=None):
        """Validate file MIME type"""
        if allowed_mimes is None:
            allowed_mimes = FileValidator.ALLOWED_IMAGE_MIMES
        
        try:
            # Read first chunk to determine mime type
            file.seek(0)
            mime = magic.from_buffer(file.read(2048), mime=True)
            file.seek(0)
            
            # Allow if detected as DICOM by header even if mime is unknown
            if mime not in allowed_mimes and not FileValidator._is_dicom(file):
                raise DRFValidationError(
                    f"Invalid file type '{mime}'. Allowed types: {', '.join(allowed_mimes)}"
                )
        except Exception as e:
            raise DRFValidationError(f"Could not determine file type: {str(e)}")
        
        return True
    
    @staticmethod
    def validate_image_file(file):
        """Comprehensive image file validation supporting JPEG/PNG and DICOM (.dcm)"""
        FileValidator.validate_file_extension(file)
        FileValidator.validate_file_size(file)
        FileValidator.validate_file_mime_type(file)
        
        # Determine if DICOM
        is_dicom = False
        ext = os.path.splitext(file.name)[1][1:].lower()
        if ext == 'dcm' or FileValidator._is_dicom(file):
            is_dicom = True
        
        if is_dicom:
            # Validate DICOM structure using pydicom
            try:
                import pydicom  # Lazy import
                file.seek(0)
                ds = pydicom.dcmread(file, stop_before_pixels=True, force=True)
                # Basic sanity checks
                _ = getattr(ds, 'SOPClassUID', None)  # Access some attribute
                file.seek(0)
            except Exception as e:
                raise DRFValidationError(f"Invalid DICOM file: {str(e)}")
            return True
        
        # Additional PIL validation for standard images
        try:
            file.seek(0)
            img = Image.open(file)
            img.verify()
            file.seek(0)
        except Exception as e:
            raise DRFValidationError(f"Invalid or corrupted image file: {str(e)}")
        
        return True


class PasswordValidator:
    """Custom password validator with strict requirements"""
    
    MIN_LENGTH = 12
    
    @staticmethod
    def validate(password):
        """
        Validate password strength.
        Requirements:
        - At least 12 characters
        - At least one uppercase letter
        - At least one lowercase letter
        - At least one digit
        - At least one special character
        """
        errors = []
        
        if len(password) < PasswordValidator.MIN_LENGTH:
            errors.append(f"Password must be at least {PasswordValidator.MIN_LENGTH} characters long")
        
        if not any(c.isupper() for c in password):
            errors.append("Password must contain at least one uppercase letter")
        
        if not any(c.islower() for c in password):
            errors.append("Password must contain at least one lowercase letter")
        
        if not any(c.isdigit() for c in password):
            errors.append("Password must contain at least one number")
        
        special_chars = "!@#$%^&*(),.?\":{}|<>_-+=[]';/~`"
        if not any(c in special_chars for c in password):
            errors.append("Password must contain at least one special character")
        
        if errors:
            raise DRFValidationError(errors)
        
        return True


class InputSanitizer:
    """Sanitize user inputs to prevent injection attacks"""
    
    @staticmethod
    def sanitize_string(value, max_length=None):
        """Sanitize string input"""
        if not isinstance(value, str):
            return value
        
        # Remove null bytes
        value = value.replace('\x00', '')
        
        # Trim whitespace
        value = value.strip()
        
        # Enforce max length
        if max_length and len(value) > max_length:
            raise DRFValidationError(f"Input exceeds maximum length of {max_length} characters")
        
        return value
    
    @staticmethod
    def sanitize_email(email):
        """Sanitize email input"""
        from django.core.validators import validate_email as django_validate_email
        
        email = InputSanitizer.sanitize_string(email, max_length=254)
        
        try:
            django_validate_email(email)
        except ValidationError:
            raise DRFValidationError("Invalid email format")
        
        return email.lower()
