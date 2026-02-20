"""
Configuration management for BITE AI.
Validates and manages environment variables and settings.
"""
import os
from typing import List, Optional
from pydantic import BaseSettings, Field, validator, EmailStr


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    Uses Pydantic for validation and type checking.
    """
    
    # Django Core Settings
    SECRET_KEY: str = Field(
        ...,
        min_length=50,
        description="Django secret key for cryptographic signing"
    )
    DEBUG: bool = Field(
        default=False,
        description="Debug mode flag"
    )
    ALLOWED_HOSTS: List[str] = Field(
        default=['localhost', '127.0.0.1'],
        description="List of allowed hostnames"
    )
    
    # Database
    DATABASE_URL: Optional[str] = Field(
        default=None,
        description="PostgreSQL database URL (optional, uses SQLite if not provided)"
    )
    
    # Security
    CORS_ALLOWED_ORIGINS: List[str] = Field(
        default=['http://localhost:3000', 'http://127.0.0.1:3000'],
        description="Allowed CORS origins"
    )
    
    # Email Configuration
    EMAIL_BACKEND: str = Field(
        default='django.core.mail.backends.console.EmailBackend',
        description="Email backend to use"
    )
    DEFAULT_FROM_EMAIL: EmailStr = Field(
        default='noreply@biteai.com',
        description="Default from email address"
    )
    SENDGRID_API_KEY: Optional[str] = Field(
        default=None,
        description="SendGrid API key for email delivery"
    )
    
    # Redis & Celery
    REDIS_URL: str = Field(
        default='redis://localhost:6379/0',
        description="Redis connection URL"
    )
    CELERY_BROKER_URL: str = Field(
        default='redis://localhost:6379/0',
        description="Celery broker URL"
    )
    CELERY_RESULT_BACKEND: str = Field(
        default='redis://localhost:6379/0',
        description="Celery result backend URL"
    )
    
    # Frontend
    FRONTEND_URL: str = Field(
        default='http://localhost:3000',
        description="Frontend application URL"
    )
    
    # File Upload
    MAX_UPLOAD_SIZE_MB: int = Field(
        default=10,
        ge=1,
        le=100,
        description="Maximum file upload size in MB"
    )
    
    # JWT Settings
    JWT_ACCESS_TOKEN_LIFETIME_MINUTES: int = Field(
        default=60,
        ge=5,
        le=1440,
        description="JWT access token lifetime in minutes"
    )
    JWT_REFRESH_TOKEN_LIFETIME_DAYS: int = Field(
        default=7,
        ge=1,
        le=90,
        description="JWT refresh token lifetime in days"
    )
    
    # ML Service (if applicable)
    ML_SERVICE_URL: Optional[str] = Field(
        default="http://vit-service:8001/predict",
        description="Primary ML service prediction endpoint (ViT)",
    )
    
    # Monitoring
    SENTRY_DSN: Optional[str] = Field(
        default=None,
        description="Sentry DSN for error tracking"
    )
    
    # Validators
    @validator('SECRET_KEY')
    def validate_secret_key(cls, v):
        """Ensure SECRET_KEY is secure."""
        if 'insecure' in v.lower():
            raise ValueError(
                'SECRET_KEY must not contain "insecure". '
                'Please set a secure SECRET_KEY in your environment.'
            )
        if len(v) < 50:
            raise ValueError(
                'SECRET_KEY must be at least 50 characters long for security.'
            )
        return v
    
    @validator('ALLOWED_HOSTS')
    def validate_allowed_hosts(cls, v, values):
        """Validate ALLOWED_HOSTS for production."""
        debug = values.get('DEBUG', False)
        
        if not debug:
            # In production, should not include wildcards or localhost
            if '*' in v:
                raise ValueError(
                    'ALLOWED_HOSTS should not contain wildcards in production'
                )
            if 'localhost' in v or '127.0.0.1' in v:
                raise ValueError(
                    'ALLOWED_HOSTS should not include localhost in production'
                )
        
        return v
    
    @validator('CORS_ALLOWED_ORIGINS')
    def validate_cors_origins(cls, v, values):
        """Validate CORS origins for production."""
        debug = values.get('DEBUG', False)
        
        if not debug:
            # In production, should not include localhost
            localhost_origins = [
                'http://localhost:3000',
                'http://127.0.0.1:3000',
                'http://localhost',
                'http://127.0.0.1'
            ]
            for origin in v:
                if origin in localhost_origins:
                    raise ValueError(
                        f'CORS_ALLOWED_ORIGINS should not include localhost in production: {origin}'
                    )
        
        return v
    
    @validator('MAX_UPLOAD_SIZE_MB')
    def validate_upload_size(cls, v):
        """Ensure upload size is reasonable."""
        if v > 100:
            raise ValueError('MAX_UPLOAD_SIZE_MB cannot exceed 100MB')
        return v
    
    class Config:
        """Pydantic configuration."""
        env_file = '.env'
        env_file_encoding = 'utf-8'
        case_sensitive = False
        
        # Allow parsing from environment variables
        @classmethod
        def parse_env_var(cls, field_name: str, raw_val: str):
            """Parse environment variables."""
            # Handle comma-separated lists
            if field_name in ['ALLOWED_HOSTS', 'CORS_ALLOWED_ORIGINS']:
                return [item.strip() for item in raw_val.split(',') if item.strip()]
            return raw_val


def get_settings() -> Settings:
    """
    Get validated settings instance.
    
    Returns:
        Settings instance
        
    Raises:
        ValidationError: If environment variables are invalid
    """
    return Settings()


def validate_settings() -> bool:
    """
    Validate all settings and print any errors.
    
    Returns:
        True if valid, False otherwise
    """
    try:
        settings = get_settings()
        print("✅ All settings validated successfully!")
        return True
    except Exception as e:
        print(f"❌ Settings validation failed:")
        print(f"   {e}")
        return False
