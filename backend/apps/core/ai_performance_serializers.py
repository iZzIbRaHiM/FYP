"""
AI Performance Serializers - BITE AI Platform
"""

from rest_framework import serializers
from apps.core.ai_performance_models import (
    AIModelVersion,
    AIPerformanceByCondition,
    AIConfidenceDistribution,
    AIRetrainingLog,
    DentistFeedbackStats,
    AISystemMetrics
)


class AIModelVersionSerializer(serializers.ModelSerializer):
    """Serializer for AI model versions"""
    
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = AIModelVersion
        fields = [
            'id', 'version', 'description', 'accuracy', 'precision', 
            'recall', 'f1_score', 'false_positive_rate', 'false_negative_rate',
            'avg_processing_time_ms', 'is_active', 'deployed_at', 
            'created_at', 'created_by_name'
        ]
        read_only_fields = ['id', 'created_at']


class AIPerformanceByConditionSerializer(serializers.ModelSerializer):
    """Serializer for performance by condition"""
    
    condition_type_display = serializers.CharField(source='get_condition_type_display', read_only=True)
    
    class Meta:
        model = AIPerformanceByCondition
        fields = [
            'id', 'condition_type', 'condition_type_display',
            'accuracy', 'precision', 'recall', 'f1_score',
            'total_samples', 'correct_predictions', 'updated_at'
        ]


class AIConfidenceDistributionSerializer(serializers.ModelSerializer):
    """Serializer for confidence distribution"""
    
    range_label = serializers.SerializerMethodField()
    
    class Meta:
        model = AIConfidenceDistribution
        fields = ['id', 'range_start', 'range_end', 'range_label', 'count', 'updated_at']
    
    def get_range_label(self, obj):
        return f"{obj.range_start:.0%}-{obj.range_end:.0%}"


class AIRetrainingLogSerializer(serializers.ModelSerializer):
    """Serializer for retraining logs"""
    
    initiated_by_name = serializers.CharField(source='initiated_by.get_full_name', read_only=True)
    model_version_name = serializers.CharField(source='model_version.version', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    duration_minutes = serializers.SerializerMethodField()
    
    class Meta:
        model = AIRetrainingLog
        fields = [
            'id', 'model_version_name', 'initiated_by_name', 'reason',
            'status', 'status_display', 'training_samples', 'validation_samples',
            'improvement_notes', 'accuracy_improvement', 'started_at',
            'completed_at', 'duration_minutes'
        ]
    
    def get_duration_minutes(self, obj):
        if obj.completed_at and obj.started_at:
            delta = obj.completed_at - obj.started_at
            return round(delta.total_seconds() / 60, 2)
        return None


class DentistFeedbackStatsSerializer(serializers.ModelSerializer):
    """Serializer for dentist feedback statistics"""
    
    class Meta:
        model = DentistFeedbackStats
        fields = [
            'id', 'total_reviews', 'confirmed_findings', 'rejected_findings',
            'modified_findings', 'confirmation_rate', 'period_start', 
            'period_end', 'updated_at'
        ]


class AISystemMetricsSerializer(serializers.ModelSerializer):
    """Serializer for system metrics"""
    
    success_rate = serializers.SerializerMethodField()
    
    class Meta:
        model = AISystemMetrics
        fields = [
            'id', 'avg_processing_time_ms', 'uptime_percentage', 'error_rate',
            'total_requests', 'successful_requests', 'failed_requests',
            'success_rate', 'cpu_usage_avg', 'memory_usage_avg',
            'recorded_at', 'period_hours'
        ]
    
    def get_success_rate(self, obj):
        if obj.total_requests > 0:
            return (obj.successful_requests / obj.total_requests) * 100
        return 0.0


class AIPerformanceDashboardSerializer(serializers.Serializer):
    """Unified serializer for the entire AI performance dashboard"""
    
    # Current active model
    active_model = AIModelVersionSerializer()
    
    # Model comparison (current vs previous)
    model_comparison = serializers.ListField(child=AIModelVersionSerializer())
    
    # Performance by condition
    performance_by_condition = serializers.ListField(child=AIPerformanceByConditionSerializer())
    
    # Confidence distribution
    confidence_distribution = serializers.ListField(child=AIConfidenceDistributionSerializer())
    
    # False positive/negative trends
    fp_fn_trends = serializers.DictField()
    
    # Dentist feedback stats
    dentist_feedback = DentistFeedbackStatsSerializer()
    
    # System metrics
    system_metrics = AISystemMetricsSerializer()
    
    # Retraining history
    retraining_history = serializers.ListField(child=AIRetrainingLogSerializer())
    
    # Summary statistics
    summary = serializers.DictField()
