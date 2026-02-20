from django.db import models
from django.conf import settings
import uuid


class DentalImage(models.Model):
    """Model for dental images"""
    
    IMAGE_TYPE_CHOICES = [
        ('xray', 'X-Ray'),
        ('intraoral', 'Intraoral Photo'),
        ('panoramic', 'Panoramic'),
        ('cbct', 'CBCT'),
    ]
    
    STATUS_CHOICES = [
        ('uploaded', 'Uploaded'),
        ('processing', 'Processing'),
        ('processed', 'Processed'),
        ('failed', 'Failed'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    uploader = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='uploaded_images')
    patient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='patient_images', null=True, blank=True)
    
    filename = models.CharField(max_length=255)
    # Use FileField to support non-image formats (e.g., DICOM)
    file = models.FileField(upload_to='dental_images/%Y/%m/')
    file_size = models.IntegerField(help_text="File size in bytes")
    
    # Persisted preview thumbnail (JPEG)
    thumbnail = models.ImageField(upload_to='dental_images/thumbnails/%Y/%m/', null=True, blank=True)
    
    image_type = models.CharField(max_length=20, choices=IMAGE_TYPE_CHOICES)
    tooth_region = models.CharField(max_length=50, blank=True, help_text="Specific tooth or region")
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploaded')
    quality_score = models.FloatField(null=True, blank=True, help_text="Image quality score (0-1)")
    
    width = models.IntegerField(null=True, blank=True)
    height = models.IntegerField(null=True, blank=True)
    
    metadata = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'dental_images'
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.filename} - {self.image_type}"
