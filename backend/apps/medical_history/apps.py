"""
Medical History App Configuration
"""
from django.apps import AppConfig


class MedicalHistoryConfig(AppConfig):
    """Configuration for Medical History app"""
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.medical_history'
    verbose_name = 'Medical History'
    
    def ready(self):
        """Import signals when app is ready"""
        try:
            import apps.medical_history.signals
        except ImportError:
            pass
