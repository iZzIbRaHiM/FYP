from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
import uuid


class Feedback(models.Model):
    """
    Model for patient feedback and reviews.
    Includes ratings, text reviews, and category-specific feedback.
    """
    CATEGORY_CHOICES = [
        ('diagnosis', 'Diagnosis Quality'),
        ('wait_time', 'Wait Time'),
        ('staff', 'Staff Friendliness'),
        ('cleanliness', 'Clinic Cleanliness'),
        ('treatment', 'Treatment Outcome'),
        ('communication', 'Communication'),
        ('overall', 'Overall Experience'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feedback_given',
        limit_choices_to={'role': 'patient'}
    )
    dentist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feedback_received',
        limit_choices_to={'role': 'dentist'},
        null=True,
        blank=True
    )
    appointment = models.ForeignKey(
        'appointments.Appointment',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='feedback'
    )
    
    # Ratings (1-5 stars)
    overall_rating = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="Overall rating (1-5 stars)"
    )
    diagnosis_rating = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        null=True,
        blank=True,
        help_text="Diagnosis clarity rating"
    )
    wait_time_rating = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        null=True,
        blank=True,
        help_text="Wait time satisfaction"
    )
    staff_rating = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        null=True,
        blank=True,
        help_text="Staff friendliness"
    )
    
    # Text feedback
    review_text = models.TextField(help_text="Detailed review text")
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default='overall'
    )
    
    # Sentiment analysis results (auto-generated)
    sentiment_score = models.FloatField(
        null=True,
        blank=True,
        validators=[MinValueValidator(-1.0), MaxValueValidator(1.0)],
        help_text="Sentiment score: -1 (negative) to 1 (positive)"
    )
    sentiment_label = models.CharField(
        max_length=20,
        choices=[
            ('positive', 'Positive'),
            ('neutral', 'Neutral'),
            ('negative', 'Negative'),
        ],
        null=True,
        blank=True
    )
    key_topics = models.JSONField(
        default=list,
        blank=True,
        help_text="Extracted key topics from review"
    )
    
    # Privacy
    is_anonymous = models.BooleanField(
        default=False,
        help_text="Hide patient identity in public reviews"
    )
    is_published = models.BooleanField(
        default=True,
        help_text="Show on public feedback page"
    )
    
    # Response from dentist/admin
    response_text = models.TextField(blank=True, help_text="Response from healthcare provider")
    responded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='feedback_responses'
    )
    responded_at = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['dentist', '-created_at']),
            models.Index(fields=['patient', '-created_at']),
            models.Index(fields=['sentiment_label', '-created_at']),
        ]
    
    def __str__(self):
        patient_name = "Anonymous" if self.is_anonymous else self.patient.get_full_name()
        return f"Feedback from {patient_name} - {self.overall_rating} stars"
    
    def save(self, *args, **kwargs):
        # Auto-set responded_at when response is added
        if self.response_text and not self.responded_at:
            self.responded_at = timezone.now()
        super().save(*args, **kwargs)


class SentimentAnalysisLog(models.Model):
    """
    Log of sentiment analysis operations for monitoring and debugging.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    feedback = models.ForeignKey(
        Feedback,
        on_delete=models.CASCADE,
        related_name='sentiment_logs'
    )
    model_version = models.CharField(max_length=50, default='1.0.0')
    processing_time_ms = models.IntegerField(help_text="Processing time in milliseconds")
    raw_output = models.JSONField(help_text="Raw model output for debugging")
    success = models.BooleanField(default=True)
    error_message = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Sentiment analysis for {self.feedback.id} at {self.created_at}"