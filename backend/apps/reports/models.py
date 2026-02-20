from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid


class DiagnosticReport(models.Model):
    """
    Comprehensive diagnostic report combining patient data, images, and AI findings.
    Can be exported as PDF for clinical records.
    """
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('pending_review', 'Pending Review'),
        ('reviewed', 'Reviewed'),
        ('finalized', 'Finalized'),
        ('archived', 'Archived'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='diagnostic_reports',
        limit_choices_to={'role': 'patient'}
    )
    dentist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_reports',
        limit_choices_to={'role': 'dentist'}
    )
    
    # Report metadata
    report_title = models.CharField(max_length=200)
    report_date = models.DateField(default=timezone.now)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft'
    )
    
    # Related data
    diagnoses = models.ManyToManyField(
        'diagnoses.Diagnosis',
        related_name='reports',
        blank=True
    )
    images = models.ManyToManyField(
        'images.DentalImage',
        related_name='reports',
        blank=True
    )
    
    # Clinical findings
    chief_complaint = models.TextField(
        blank=True,
        help_text="Patient's primary concern or symptoms"
    )
    medical_history_summary = models.TextField(
        blank=True,
        help_text="Relevant medical history"
    )
    clinical_findings = models.TextField(
        blank=True,
        help_text="Dentist's clinical examination findings"
    )
    ai_findings_summary = models.TextField(
        blank=True,
        help_text="Summary of AI-detected conditions"
    )
    differential_diagnoses = models.TextField(
        blank=True,
        help_text="List of possible diagnoses"
    )
    final_diagnosis = models.TextField(
        blank=True,
        help_text="Confirmed diagnosis after review"
    )
    treatment_plan = models.TextField(
        blank=True,
        help_text="Recommended treatment approach"
    )
    treatment_recommendations = models.JSONField(
        default=list,
        blank=True,
        help_text="Structured treatment recommendations"
    )
    follow_up_instructions = models.TextField(
        blank=True,
        help_text="Patient follow-up instructions"
    )
    
    # Additional notes
    dentist_notes = models.TextField(
        blank=True,
        help_text="Private notes for clinical records"
    )
    patient_notes = models.TextField(
        blank=True,
        help_text="Notes visible to patient"
    )
    
    # PDF export
    pdf_file = models.FileField(
        upload_to='reports/pdfs/',
        null=True,
        blank=True,
        help_text="Generated PDF report"
    )
    pdf_generated_at = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    finalized_at = models.DateTimeField(null=True, blank=True)
    finalized_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='finalized_reports'
    )
    
    class Meta:
        ordering = ['-report_date', '-created_at']
        indexes = [
            models.Index(fields=['patient', '-report_date']),
            models.Index(fields=['dentist', '-report_date']),
            models.Index(fields=['status', '-created_at']),
        ]
    
    def __str__(self):
        return f"{self.report_title} - {self.patient.get_full_name()} ({self.report_date})"
    
    def save(self, *args, **kwargs):
        # Auto-set finalized_at when status changes to finalized
        if self.status == 'finalized' and not self.finalized_at:
            self.finalized_at = timezone.now()
        super().save(*args, **kwargs)
    
    @property
    def total_diagnoses_count(self):
        """Get total number of diagnoses in this report"""
        return self.diagnoses.count()
    
    @property
    def severe_conditions_count(self):
        """Get count of severe conditions detected"""
        return self.diagnoses.filter(severity='severe').count()


class ReportTemplate(models.Model):
    """
    Customizable templates for diagnostic reports.
    Allows clinics to create branded report formats.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    
    # Template content
    header_html = models.TextField(
        blank=True,
        help_text="HTML content for report header (clinic logo, letterhead)"
    )
    footer_html = models.TextField(
        blank=True,
        help_text="HTML content for report footer"
    )
    css_styles = models.TextField(
        blank=True,
        help_text="Custom CSS styles for the report"
    )
    
    # Default sections
    include_medical_history = models.BooleanField(default=True)
    include_images = models.BooleanField(default=True)
    include_ai_findings = models.BooleanField(default=True)
    include_treatment_plan = models.BooleanField(default=True)
    include_heatmaps = models.BooleanField(default=True)
    
    # Customization
    logo = models.ImageField(upload_to='reports/logos/', null=True, blank=True)
    clinic_name = models.CharField(max_length=200, blank=True)
    clinic_address = models.TextField(blank=True)
    clinic_contact = models.CharField(max_length=100, blank=True)
    
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_templates'
    )
    
    class Meta:
        ordering = ['-is_default', 'name']
    
    def __str__(self):
        return f"{self.name} {'(Default)' if self.is_default else ''}"
    
    def save(self, *args, **kwargs):
        # Ensure only one default template
        if self.is_default:
            ReportTemplate.objects.filter(is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)