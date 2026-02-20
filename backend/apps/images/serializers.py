"""
Serializers for the images app.
Handles dental image upload and processing.
"""
from typing import Dict, Any
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import DentalImage

User = get_user_model()


class DentalImageSerializer(serializers.ModelSerializer):
    """Serializer for dental images."""
    
    uploaded_by_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = DentalImage
        fields = [
            'id',
            'patient',
            'patient_name',
            'uploader',
            'uploaded_by_name',
            'filename',
            'file',
            'file_size',
            'thumbnail',
            'thumbnail_url',
            'image_type',
            'tooth_region',
            'status',
            'quality_score',
            'width',
            'height',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'uploader',
            'uploaded_by_name',
            'patient_name',
            'file_size',
            'thumbnail',
            'thumbnail_url',
            'status',
            'quality_score',
            'width',
            'height',
            'metadata',
            'created_at',
            'updated_at',
        ]
    
    def get_uploaded_by_name(self, obj: DentalImage) -> str:
        """Get the name of the user who uploaded the image."""
        if getattr(obj, 'uploader', None):
            return f"{obj.uploader.first_name} {obj.uploader.last_name}".strip() or obj.uploader.email
        return "Unknown"
    
    def get_patient_name(self, obj: DentalImage) -> str:
        """Get the patient's name."""
        if getattr(obj, 'patient', None):
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip() or obj.patient.email
        return "Unknown"

    def get_thumbnail_url(self, obj: DentalImage) -> str:
        return obj.thumbnail.url if obj.thumbnail else None


class DentalImageListSerializer(serializers.ModelSerializer):
    """Serializer for listing dental images (minimal fields)."""
    
    patient_name = serializers.SerializerMethodField()
    uploaded_by_name = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = DentalImage
        fields = [
            'id',
            'filename',
            'patient_name',
            'uploaded_by_name',
            'thumbnail_url',
            'file_url',
            'image_type',
            'tooth_region',
            'status',
            'quality_score',
            'created_at',
        ]
    
    def get_uploaded_by_name(self, obj: DentalImage) -> str:
        if getattr(obj, 'uploader', None):
            return f"{obj.uploader.first_name} {obj.uploader.last_name}".strip() or obj.uploader.email
        return "Unknown"
    
    def get_patient_name(self, obj: DentalImage) -> str:
        if getattr(obj, 'patient', None):
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip() or obj.patient.email
        return "Unknown"

    def get_thumbnail_url(self, obj: DentalImage) -> str:
        return obj.thumbnail.url if obj.thumbnail else None

    def get_file_url(self, obj: DentalImage) -> str:
        """Full image URL for display (e.g. in diagnosis detail)."""
        if not obj.file:
            return None
        request = self.context.get('request')
        url = obj.file.url
        if request and url:
            return request.build_absolute_uri(url)
        return url


class DentalImageUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating dental image metadata."""
    
    class Meta:
        model = DentalImage
        fields = [
            'image_type',
            'tooth_region',
            'metadata',
        ]
