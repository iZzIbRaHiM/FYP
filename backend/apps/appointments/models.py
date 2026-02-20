from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from django.utils import timezone
import uuid

# Import consultation models
from .consultation_models import ConsultationNote, TreatmentPlanItem


class Appointment(models.Model):
    """
    Model representing a dental appointment.
    Supports scheduling, rescheduling, cancellation, and status tracking.
    """
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
        ('rescheduled', 'Rescheduled'),
    ]
    
    APPOINTMENT_TYPE_CHOICES = [
        ('checkup', 'General Checkup'),
        ('cleaning', 'Dental Cleaning'),
        ('filling', 'Filling'),
        ('extraction', 'Tooth Extraction'),
        ('root_canal', 'Root Canal'),
        ('consultation', 'Consultation'),
        ('follow_up', 'Follow-up'),
        ('emergency', 'Emergency'),
        ('other', 'Other'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='patient_appointments',
        limit_choices_to={'role': 'patient'}
    )
    dentist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='dentist_appointments',
        limit_choices_to={'role': 'dentist'}
    )
    appointment_date = models.DateField()
    appointment_time = models.TimeField()
    duration_minutes = models.IntegerField(
        default=30,
        validators=[MinValueValidator(15)]
    )
    appointment_type = models.CharField(
        max_length=20,
        choices=APPOINTMENT_TYPE_CHOICES,
        default='checkup'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='scheduled'
    )
    reason = models.TextField(blank=True, help_text="Patient's reason for visit")
    notes = models.TextField(blank=True, help_text="Dentist's notes")
    
    # Reminder tracking
    reminder_sent = models.BooleanField(default=False)
    reminder_sent_at = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_appointments'
    )
    
    class Meta:
        ordering = ['-appointment_date', '-appointment_time']
        indexes = [
            models.Index(fields=['appointment_date', 'appointment_time']),
            models.Index(fields=['patient', 'status']),
            models.Index(fields=['dentist', 'status']),
        ]
        unique_together = ['dentist', 'appointment_date', 'appointment_time']
    
    def __str__(self):
        return f"{self.patient.get_full_name()} - {self.dentist.get_full_name()} on {self.appointment_date} at {self.appointment_time}"
    
    @property
    def is_past(self):
        """Check if appointment is in the past"""
        appointment_datetime = timezone.make_aware(
            timezone.datetime.combine(self.appointment_date, self.appointment_time)
        )
        return appointment_datetime < timezone.now()
    
    @property
    def is_upcoming(self):
        """Check if appointment is upcoming (in the future and not completed/cancelled)"""
        appointment_datetime = timezone.make_aware(
            timezone.datetime.combine(self.appointment_date, self.appointment_time)
        )
        return (
            appointment_datetime > timezone.now() and
            self.status in ['scheduled', 'confirmed']
        )


class AppointmentSlot(models.Model):
    """
    Model representing available appointment time slots for dentists.
    Used for managing dentist availability and scheduling.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dentist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='appointment_slots',
        limit_choices_to={'role': 'dentist'}
    )
    day_of_week = models.IntegerField(
        choices=[
            (0, 'Monday'),
            (1, 'Tuesday'),
            (2, 'Wednesday'),
            (3, 'Thursday'),
            (4, 'Friday'),
            (5, 'Saturday'),
            (6, 'Sunday'),
        ],
        help_text="0=Monday, 6=Sunday"
    )
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_available = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['day_of_week', 'start_time']
        unique_together = ['dentist', 'day_of_week', 'start_time']
    
    def __str__(self):
        days = dict(self._meta.get_field('day_of_week').choices)
        return f"{self.dentist.get_full_name()} - {days[self.day_of_week]} {self.start_time}-{self.end_time}"