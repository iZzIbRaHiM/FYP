"""
Celery configuration for BITE AI
Handles background tasks like email reminders
"""
import os
from celery import Celery
from celery.schedules import crontab

# Set the default Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')

# Create Celery app
app = Celery('bite_ai')

# Load config from Django settings with 'CELERY' namespace
app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover tasks from all installed apps
app.autodiscover_tasks()

# Configure periodic tasks schedule
app.conf.beat_schedule = {
    'send-daily-appointment-reminders': {
        'task': 'apps.appointments.tasks.send_daily_appointment_reminders',
        'schedule': crontab(hour=9, minute=0),  # Run daily at 9:00 AM
    },
    'cleanup-old-appointments': {
        'task': 'apps.appointments.tasks.cleanup_old_appointments',
        'schedule': crontab(hour=1, minute=0),  # Run daily at 1:00 AM
    },
}

# Celery configuration
app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
)

@app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Debug task to test Celery is working"""
    print(f'Request: {self.request!r}')
