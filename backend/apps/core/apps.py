"""
Core app configuration.
"""
from django.apps import AppConfig


class CoreConfig(AppConfig):
    """Configuration for core app."""
    
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.core'
    verbose_name = 'Core'
    
    def ready(self):
        """Import signals and perform startup tasks."""
        try:
            # Import signal handlers to invalidate dashboards on changes
            from . import signals  # noqa: F401
        except Exception:
            pass
