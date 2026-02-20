"""
Models for the diagnoses app.
Stores AI-generated diagnoses and related data.
"""
from django.db import models
from django.contrib.auth import get_user_model
from apps.images.models import DentalImage

User = get_user_model()


class Diagnosis(models.Model):
    """
    Model for storing AI-generated diagnoses.
    """
    
    SEVERITY_CHOICES = [
        ('NORMAL', 'Normal'),
        ('MILD', 'Mild'),
        ('MODERATE', 'Moderate'),
        ('SEVERE', 'Severe'),
    ]
    
    STATUS_CHOICES = [
        ('PENDING_REVIEW', 'Pending Review'),
        ('REVIEWED', 'Reviewed'),
        ('CONFIRMED', 'Confirmed'),
        ('REJECTED', 'Rejected'),
    ]
    
    image = models.OneToOneField(
        DentalImage,
        on_delete=models.CASCADE,
        related_name='ai_diagnosis'
    )
    
    # AI Model Information
    model_version = models.CharField(max_length=50)
    model_name = models.CharField(max_length=100, default='Swin-UNet')
    
    # Per-inference metrics
    inference_latency_ms = models.IntegerField(null=True, blank=True)
    inference_job_id = models.CharField(max_length=64, blank=True)
    
    # Diagnosis Results
    primary_diagnosis = models.CharField(max_length=100)
    secondary_diagnoses = models.JSONField(default=list, blank=True)
    confidence_score = models.FloatField()
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    
    # Detailed Results
    detected_conditions = models.JSONField(default=dict)
    tooth_specific_findings = models.JSONField(default=dict, blank=True)
    
    # Additional dental findings
    bone_loss_metrics = models.JSONField(default=dict, blank=True)
    fracture_regions = models.JSONField(default=list, blank=True)
    missing_teeth = models.JSONField(default=list, blank=True)
    
    # Explainability
    heatmap_image = models.ImageField(
        upload_to='diagnosis/heatmaps/',
        null=True,
        blank=True
    )
    attention_regions = models.JSONField(default=list, blank=True)
    
    # Clinical Information
    findings = models.TextField()
    recommendations = models.TextField()
    differential_diagnosis = models.TextField(blank=True)
    
    # Review Information
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING_REVIEW'
    )
    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_diagnoses'
    )
    review_notes = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'diagnoses'
        ordering = ['-created_at']
    
    def __str__(self) -> str:
        return f"Diagnosis for {self.image} - {self.primary_diagnosis}"


class DiagnosisCondition(models.Model):
    """
    Model for storing individual conditions detected in a diagnosis.
    """
    
    diagnosis = models.ForeignKey(
        Diagnosis,
        on_delete=models.CASCADE,
        related_name='conditions'
    )
    
    condition_name = models.CharField(max_length=100)
    condition_code = models.CharField(max_length=20, blank=True)  # ICD-10 or similar
    confidence = models.FloatField()
    severity = models.CharField(max_length=20, choices=Diagnosis.SEVERITY_CHOICES)
    
    affected_tooth = models.CharField(max_length=10, blank=True)
    location_details = models.JSONField(default=dict, blank=True)
    
    description = models.TextField()
    treatment_suggestions = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'diagnosis_conditions'
        ordering = ['-confidence']
    
    def __str__(self) -> str:
        return f"{self.condition_name} ({self.confidence:.2%})"