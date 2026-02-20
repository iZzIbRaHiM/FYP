"""
Messaging app configuration.
"""
from django.apps import AppConfig


class MessagingConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.messaging'
    verbose_name = 'Messaging'
    
    def ready(self):
        """Import signals when app is ready."""
        try:
            import apps.messaging.signals  # noqa
        except ImportError:
            pass
