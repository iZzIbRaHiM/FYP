"""
Consultation notes models for storing dentist-patient consultation details.
"""
from django.db import models
from django.conf import settings
import uuid


class ConsultationNote(models.Model):
    """
    Model for storing consultation notes from appointments.
    Supports comprehensive clinical documentation and treatment planning.
    """
    
    URGENCY_CHOICES = [
        ('routine', 'Routine'),
        ('priority', 'Priority'),
        ('urgent', 'Urgent'),
        ('emergency', 'Emergency'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    appointment = models.OneToOneField(
        'appointments.Appointment',
        on_delete=models.CASCADE,
        related_name='consultation_note'
    )
    dentist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='consultation_notes',
        limit_choices_to={'role': 'dentist'}
    )
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='patient_consultation_notes',
        limit_choices_to={'role': 'patient'}
    )
    
    # Chief Complaint
    chief_complaint = models.TextField(
        help_text="Patient's primary concern or reason for visit"
    )
    
    # Clinical Examination
    clinical_findings = models.TextField(
        blank=True,
        help_text="Detailed clinical examination findings"
    )
    oral_hygiene_status = models.CharField(
        max_length=20,
        choices=[
            ('excellent', 'Excellent'),
            ('good', 'Good'),
            ('fair', 'Fair'),
            ('poor', 'Poor'),
        ],
        blank=True
    )
    
    # Vital Signs (optional but good practice)
    blood_pressure = models.CharField(max_length=20, blank=True)
    pulse_rate = models.IntegerField(null=True, blank=True)
    temperature = models.DecimalField(
        max_digits=4,
        decimal_places=1,
        null=True,
        blank=True
    )
    
    # Diagnosis and Assessment
    diagnosis = models.TextField(help_text="Clinical diagnosis")
    differential_diagnosis = models.TextField(
        blank=True,
        help_text="Alternative diagnoses considered"
    )
    severity_assessment = models.CharField(
        max_length=20,
        choices=[
            ('mild', 'Mild'),
            ('moderate', 'Moderate'),
            ('severe', 'Severe'),
        ],
        blank=True
    )
    
    # Treatment Plan
    treatment_plan = models.TextField(
        help_text="Recommended treatment approach"
    )
    procedures_performed = models.TextField(
        blank=True,
        help_text="Procedures performed during this visit"
    )
    
    # Medications
    medications_prescribed = models.JSONField(
        default=list,
        blank=True,
        help_text="List of prescribed medications with dosage"
    )
    
    # Follow-up and Recommendations
    follow_up_required = models.BooleanField(default=False)
    follow_up_date = models.DateField(null=True, blank=True)
    follow_up_instructions = models.TextField(blank=True)
    home_care_instructions = models.TextField(
        blank=True,
        help_text="Patient instructions for home care"
    )
    
    # Additional Information
    urgency_level = models.CharField(
        max_length=20,
        choices=URGENCY_CHOICES,
        default='routine'
    )
    estimated_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    # Attachments
    attachments = models.JSONField(
        default=list,
        blank=True,
        help_text="References to images, reports, or other files"
    )
    
    # Privacy and Audit
    is_private = models.BooleanField(
        default=False,
        help_text="Mark as private/sensitive note"
    )
    shared_with_patient = models.BooleanField(default=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'consultation_notes'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['patient', 'created_at']),
            models.Index(fields=['dentist', 'created_at']),
            models.Index(fields=['appointment']),
        ]
    
    def __str__(self):
        return f"Consultation for {self.patient.get_full_name()} on {self.created_at.date()}"


class TreatmentPlanItem(models.Model):
    """
    Individual items/procedures in a treatment plan.
    """
    
    STATUS_CHOICES = [
        ('planned', 'Planned'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    consultation_note = models.ForeignKey(
        ConsultationNote,
        on_delete=models.CASCADE,
        related_name='treatment_items'
    )
    
    procedure_name = models.CharField(max_length=200)
    procedure_code = models.CharField(max_length=50, blank=True)
    description = models.TextField(blank=True)
    
    # Scheduling
    priority = models.IntegerField(default=1, help_text="Order of treatment")
    estimated_duration = models.IntegerField(
        null=True,
        blank=True,
        help_text="Estimated duration in minutes"
    )
    scheduled_date = models.DateField(null=True, blank=True)
    
    # Cost
    estimated_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='planned'
    )
    completion_date = models.DateField(null=True, blank=True)
    completion_notes = models.TextField(blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'treatment_plan_items'
        ordering = ['priority', 'created_at']
    
    def __str__(self):
        return f"{self.procedure_name} - {self.status}"
