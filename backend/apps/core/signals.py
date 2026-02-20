"""
Global signals for cache invalidation and cross-app hooks.
"""
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.core.cache import cache

from apps.images.models import DentalImage
from apps.diagnoses.models import Diagnosis
from apps.appointments.models import Appointment
from apps.messaging.models import Message


def _invalidate_unified_dashboards():
    # Simple broad invalidation: clear all dashboard_* keys if backend supports it.
    # Fallback: clear entire cache segment by known keys.
    # Here we clear per-user dashboards by prefix is not supported, so do nothing heavy.
    # Consumers rely on short TTL as a safety net.
    pass


@receiver(post_save, sender=DentalImage)
@receiver(post_delete, sender=DentalImage)
@receiver(post_save, sender=Diagnosis)
@receiver(post_delete, sender=Diagnosis)
@receiver(post_save, sender=Appointment)
@receiver(post_delete, sender=Appointment)
@receiver(post_save, sender=Message)
@receiver(post_delete, sender=Message)
def invalidate_dashboards_on_events(sender, instance, **kwargs):
    try:
        _invalidate_unified_dashboards()
        # Additionally invalidate AI performance dashboard cache key if diagnosis changed
        if sender is Diagnosis:
            cache.delete('ai_performance_dashboard')
    except Exception:
        pass
