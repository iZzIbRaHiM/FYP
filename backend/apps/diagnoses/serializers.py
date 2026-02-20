"""
Serializers for the diagnoses app.
"""
from typing import Dict, Any
from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import Diagnosis, DiagnosisCondition
from apps.images.serializers import DentalImageListSerializer

User = get_user_model()


class DiagnosisConditionSerializer(serializers.ModelSerializer):
    """Serializer for diagnosis conditions."""
    
    class Meta:
        model = DiagnosisCondition
        fields = [
            'id',
            'condition_name',
            'condition_code',
            'confidence',
            'severity',
            'affected_tooth',
            'location_details',
            'description',
            'treatment_suggestions',
            'created_at',
        ]


class DiagnosisSerializer(serializers.ModelSerializer):
    """Serializer for diagnoses."""
    
    conditions = DiagnosisConditionSerializer(many=True, read_only=True)
    image_details = DentalImageListSerializer(source='image', read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Diagnosis
        fields = [
            'id',
            'image',
            'image_details',
            'model_version',
            'model_name',
            'inference_latency_ms',
            'inference_job_id',
            'primary_diagnosis',
            'secondary_diagnoses',
            'confidence_score',
            'severity',
            'detected_conditions',
            'tooth_specific_findings',
            'bone_loss_metrics',
            'fracture_regions',
            'missing_teeth',
            'heatmap_image',
            'attention_regions',
            'findings',
            'recommendations',
            'differential_diagnosis',
            'status',
            'reviewed_by',
            'reviewed_by_name',
            'review_notes',
            'reviewed_at',
            'conditions',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'model_version',
            'model_name',
            'inference_latency_ms',
            'inference_job_id',
            'primary_diagnosis',
            'secondary_diagnoses',
            'confidence_score',
            'severity',
            'detected_conditions',
            'tooth_specific_findings',
            'bone_loss_metrics',
            'fracture_regions',
            'missing_teeth',
            'heatmap_image',
            'attention_regions',
            'findings',
            'recommendations',
            'differential_diagnosis',
            'created_at',
            'updated_at',
        ]
    
    def get_reviewed_by_name(self, obj: Diagnosis) -> str:
        """Get the name of the reviewer."""
        if obj.reviewed_by:
            full = f"{obj.reviewed_by.first_name} {obj.reviewed_by.last_name}".strip()
            return full or getattr(obj.reviewed_by, 'email', None)
        return None


class DiagnosisListSerializer(serializers.ModelSerializer):
    """Serializer for listing diagnoses (minimal fields)."""
    
    patient_name = serializers.SerializerMethodField()
    image_type = serializers.CharField(source='image.image_type', default='')
    image = serializers.SerializerMethodField()
    
    class Meta:
        model = Diagnosis
        fields = [
            'id',
            'patient_name',
            'image_type',
            'image',
            'primary_diagnosis',
            'confidence_score',
            'severity',
            'status',
            'findings',
            'recommendations',
            'review_notes',
            'reviewed_at',
            'created_at',
        ]
    
    def get_patient_name(self, obj: Diagnosis) -> str:
        """Get the patient's name."""
        if obj.image and obj.image.patient:
            full = f"{obj.image.patient.first_name} {obj.image.patient.last_name}".strip()
            return full or getattr(obj.image.patient, 'email', 'Unknown')
        return "Unknown"
    
    def get_image(self, obj: Diagnosis) -> dict:
        """Include image with URL and patient for dentist verification view."""
        if not obj.image:
            return None
        img = obj.image
        patient = img.patient
        request = self.context.get('request')
        def _abs_url(url):
            if url and request:
                return request.build_absolute_uri(url)
            return url
        data = {
            'id': str(img.id),
            'image_url': _abs_url(img.file.url) if img.file else None,
            'thumbnail_url': _abs_url(img.thumbnail.url) if img.thumbnail else None,
            'uploaded_at': img.created_at.isoformat() if img.created_at else None,
        }
        if patient:
            data['patient'] = {
                'id': str(patient.id),
                'first_name': patient.first_name or '',
                'last_name': patient.last_name or '',
                'email': patient.email or '',
            }
        else:
            data['patient'] = None
        return data


class DiagnosisReviewSerializer(serializers.ModelSerializer):
    """Serializer for reviewing diagnoses."""
    
    class Meta:
        model = Diagnosis
        fields = [
            'status',
            'review_notes',
        ]
    
    def validate_status(self, value: str) -> str:
        """Validate status transition."""
        if value not in ['REVIEWED', 'CONFIRMED', 'REJECTED']:
            raise serializers.ValidationError(
                "Status must be REVIEWED, CONFIRMED, or REJECTED."
            )
        return value
    
    def update(self, instance: Diagnosis, validated_data: Dict[str, Any]) -> Diagnosis:
        """Update diagnosis with review information."""
        from django.utils import timezone
        
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            instance.reviewed_by = request.user
            instance.reviewed_at = timezone.now()
        
        return super().update(instance, validated_data)
