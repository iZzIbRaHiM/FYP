from rest_framework import serializers
from .models import Feedback, SentimentAnalysisLog
from apps.accounts.serializers import UserSerializer


class FeedbackSerializer(serializers.ModelSerializer):
    """Serializer for patient feedback"""
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True)
    sentiment_label_display = serializers.CharField(source='get_sentiment_label_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    
    class Meta:
        model = Feedback
        fields = [
            'id', 'patient', 'patient_name', 'dentist', 'dentist_name',
            'appointment', 'overall_rating', 'diagnosis_rating',
            'wait_time_rating', 'staff_rating', 'review_text',
            'category', 'category_display',
            'sentiment_score', 'sentiment_label', 'sentiment_label_display',
            'key_topics', 'is_anonymous', 'is_published',
            'response_text', 'responded_by', 'responded_at',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'sentiment_score', 'sentiment_label', 'key_topics',
            'responded_at', 'created_at', 'updated_at'
        ]
    
    def create(self, validated_data):
        """Create feedback with current user as patient"""
        user = self.context['request'].user
        validated_data['patient'] = user
        return super().create(validated_data)
    
    def to_representation(self, instance):
        """Hide patient details if anonymous"""
        data = super().to_representation(instance)
        if instance.is_anonymous:
            data['patient_name'] = 'Anonymous'
            data.pop('patient', None)
        return data


class FeedbackCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating feedback"""
    
    class Meta:
        model = Feedback
        fields = [
            'dentist', 'appointment', 'overall_rating',
            'diagnosis_rating', 'wait_time_rating', 'staff_rating',
            'review_text', 'category', 'is_anonymous'
        ]
    
    def validate_overall_rating(self, value):
        """Validate overall rating is between 1 and 5"""
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5 stars.")
        return value
    
    def create(self, validated_data):
        """Create feedback with current user as patient"""
        user = self.context['request'].user
        validated_data['patient'] = user
        return super().create(validated_data)


class FeedbackResponseSerializer(serializers.ModelSerializer):
    """Serializer for responding to feedback (dentist/admin only)"""
    
    class Meta:
        model = Feedback
        fields = ['response_text']
    
    def update(self, instance, validated_data):
        """Update feedback with response"""
        user = self.context['request'].user
        validated_data['responded_by'] = user
        return super().update(instance, validated_data)


class SentimentAnalysisLogSerializer(serializers.ModelSerializer):
    """Serializer for sentiment analysis logs"""
    
    class Meta:
        model = SentimentAnalysisLog
        fields = [
            'id', 'feedback', 'model_version', 'processing_time_ms',
            'raw_output', 'success', 'error_message', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
