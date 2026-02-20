"""
AI Performance Metrics Models - BITE AI Platform
Tracks AI model performance, versions, and retraining history
"""

from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.core.cache import cache
import uuid

User = get_user_model()


class AIModelVersion(models.Model):
    """Tracks different versions of the AI model"""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    version = models.CharField(max_length=50, unique=True)
    description = models.TextField()
    
    # Performance metrics
    accuracy = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    precision = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    recall = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    f1_score = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    
    # False positive/negative rates
    false_positive_rate = models.FloatField(default=0.0)
    false_negative_rate = models.FloatField(default=0.0)
    
    # Technical metrics
    avg_processing_time_ms = models.IntegerField(help_text="Average processing time in milliseconds")
    
    # Status
    is_active = models.BooleanField(default=False)
    deployed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='created_models')
    
    class Meta:
        db_table = 'ai_model_versions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['is_active']),
            models.Index(fields=['created_at']),
            models.Index(fields=['deployed_at']),
        ]
        
    def __str__(self):
        return f"Model v{self.version} ({'Active' if self.is_active else 'Inactive'})"


class AIPerformanceByCondition(models.Model):
    """Performance metrics broken down by dental condition type"""
    
    CONDITION_CHOICES = [
        ('cavity', 'Cavity'),
        ('gingivitis', 'Gingivitis'),
        ('calculus', 'Calculus'),
        ('healthy', 'Healthy'),
        ('other', 'Other'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model_version = models.ForeignKey(AIModelVersion, on_delete=models.CASCADE, related_name='condition_performance')
    condition_type = models.CharField(max_length=50, choices=CONDITION_CHOICES)
    
    # Performance metrics for this condition
    accuracy = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    precision = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    recall = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    f1_score = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    
    # Sample counts
    total_samples = models.IntegerField(default=0)
    correct_predictions = models.IntegerField(default=0)
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'ai_performance_by_condition'
        unique_together = ['model_version', 'condition_type']
        indexes = [
            models.Index(fields=['model_version', 'condition_type']),
        ]
        
    def __str__(self):
        return f"{self.model_version.version} - {self.condition_type}: {self.accuracy:.2%}"


class AIConfidenceDistribution(models.Model):
    """Tracks distribution of confidence scores"""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model_version = models.ForeignKey(AIModelVersion, on_delete=models.CASCADE, related_name='confidence_distribution')
    
    # Confidence score ranges (0-10%, 10-20%, etc.)
    range_start = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    range_end = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    count = models.IntegerField(default=0)
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'ai_confidence_distribution'
        ordering = ['range_start']
        indexes = [
            models.Index(fields=['model_version', 'range_start']),
        ]
        
    def __str__(self):
        return f"{self.range_start:.0%}-{self.range_end:.0%}: {self.count} predictions"


class AIRetrainingLog(models.Model):
    """Log of model retraining events"""
    
    STATUS_CHOICES = [
        ('initiated', 'Initiated'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model_version = models.ForeignKey(AIModelVersion, on_delete=models.CASCADE, related_name='retraining_logs')
    
    # Retraining details
    initiated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='initiated')
    
    # Training data
    training_samples = models.IntegerField(default=0)
    validation_samples = models.IntegerField(default=0)
    
    # Results
    improvement_notes = models.TextField(blank=True)
    accuracy_improvement = models.FloatField(null=True, blank=True)
    
    # Timestamps
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'ai_retraining_logs'
        ordering = ['-started_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['started_at']),
            models.Index(fields=['completed_at']),
        ]
        
    def __str__(self):
        return f"Retraining {self.model_version.version} - {self.status}"


class DentistFeedbackStats(models.Model):
    """Aggregated statistics on dentist agreement with AI findings"""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model_version = models.ForeignKey(AIModelVersion, on_delete=models.CASCADE, related_name='dentist_feedback')
    
    # Aggregated stats
    total_reviews = models.IntegerField(default=0)
    confirmed_findings = models.IntegerField(default=0)
    rejected_findings = models.IntegerField(default=0)
    modified_findings = models.IntegerField(default=0)
    
    # Calculated fields
    confirmation_rate = models.FloatField(default=0.0, validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    
    # Time period
    period_start = models.DateField()
    period_end = models.DateField()
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'dentist_feedback_stats'
        ordering = ['-period_end']
        indexes = [
            models.Index(fields=['model_version']),
            models.Index(fields=['period_end']),
        ]
        
    def __str__(self):
        return f"Feedback Stats: {self.confirmation_rate:.1%} confirmation rate"


class AISystemMetrics(models.Model):
    """Technical system performance metrics"""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Technical metrics
    avg_processing_time_ms = models.IntegerField()
    uptime_percentage = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(100.0)])
    error_rate = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    
    # Request stats
    total_requests = models.IntegerField(default=0)
    successful_requests = models.IntegerField(default=0)
    failed_requests = models.IntegerField(default=0)
    
    # Resource usage
    cpu_usage_avg = models.FloatField(null=True, blank=True)
    memory_usage_avg = models.FloatField(null=True, blank=True)
    
    # Time period
    recorded_at = models.DateTimeField(auto_now_add=True)
    period_hours = models.IntegerField(default=24, help_text="Metrics aggregated over this many hours")
    
    class Meta:
        db_table = 'ai_system_metrics'
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['recorded_at']),
        ]
        
    def __str__(self):
        return f"System Metrics: {self.uptime_percentage:.1f}% uptime"


# Cache invalidation for AI performance dashboard
_DASHBOARD_CACHE_KEY = 'ai_performance_dashboard'

@receiver(post_save, sender=AIModelVersion)
@receiver(post_delete, sender=AIModelVersion)
@receiver(post_save, sender=AIPerformanceByCondition)
@receiver(post_delete, sender=AIPerformanceByCondition)
@receiver(post_save, sender=AIConfidenceDistribution)
@receiver(post_delete, sender=AIConfidenceDistribution)
@receiver(post_save, sender=AIRetrainingLog)
@receiver(post_delete, sender=AIRetrainingLog)
@receiver(post_save, sender=DentistFeedbackStats)
@receiver(post_delete, sender=DentistFeedbackStats)
@receiver(post_save, sender=AISystemMetrics)
@receiver(post_delete, sender=AISystemMetrics)
def invalidate_ai_dashboard_cache(**kwargs):
    """Invalidate cached AI performance dashboard when underlying data changes."""
    try:
        cache.delete(_DASHBOARD_CACHE_KEY)
    except Exception:
        pass
