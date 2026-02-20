"""
Views for the images app.
Handles dental image upload, retrieval, and management.
"""
import logging
from typing import Any
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import ValidationError
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.conf import settings

from .models import DentalImage
from .serializers import (
    DentalImageSerializer,
    DentalImageListSerializer,
    DentalImageUpdateSerializer,
)
from .permissions import IsOwnerOrDentist
from .utils import ImageQualityChecker, ImagePreprocessor
from apps.core.validators import FileValidator
from apps.core.throttling import UploadRateThrottle
from apps.audit.models import AuditLog

User = get_user_model()
logger = logging.getLogger(__name__)


def _run_diagnosis_in_background(image_id: str, log=logger):
    """Run diagnosis in a background thread so the HTTP response is not blocked."""
    import threading

    def _run():
        try:
            from apps.diagnoses.tasks import run_diagnosis_for_image
            run_diagnosis_for_image(image_id)
            log.info(f"Background diagnosis completed for image {image_id}")
        except Exception as e:
            log.warning(f"Background diagnosis failed for image {image_id}: {e}")
            try:
                image = DentalImage.objects.get(id=image_id)
                image.status = 'uploaded'
                image.save(update_fields=['status'])
            except Exception:
                pass

    t = threading.Thread(target=_run, daemon=True)
    t.start()


class DentalImageUploadView(generics.CreateAPIView):
    """
    API endpoint for uploading dental images with comprehensive validation.
    
    POST /api/images/upload/
    Content-Type: multipart/form-data
    
    {
        "file": <image_file>,
        "image_type": "xray",
        "tooth_region": "upper_right",
        "notes": "Patient complaint: pain in upper right"
    }
    """
    queryset = DentalImage.objects.all()
    serializer_class = DentalImageSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [UploadRateThrottle]
    
    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        """Upload a new dental image with validation."""
        try:
            # Get the uploaded file
            uploaded_file = request.FILES.get('file')
            if not uploaded_file:
                raise ValidationError('No file provided')
            
            logger.info(f"Image upload started: {uploaded_file.name} by {request.user.email}")
            
            # Step 1: Validate file
            try:
                FileValidator.validate_image_file(uploaded_file)
            except ValidationError as e:
                logger.warning(f"File validation failed: {str(e)}")
                raise
            
            # Step 2: Check image quality
            quality_result = ImageQualityChecker.check_quality(uploaded_file)
            
            if not quality_result['is_acceptable']:
                logger.warning(f"Image quality too low: {quality_result['quality_score']}")
                return Response(
                    {
                        'error': 'Image quality is too low for accurate diagnosis',
                        'quality_score': quality_result['quality_score'],
                        'issues': quality_result['issues'],
                        'metadata': quality_result['metadata'],
                        'message': 'Please upload a higher quality image'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Step 3: Get dimensions from quality check metadata (avoids re-opening image)
            meta = quality_result.get('metadata', {})
            width = meta.get('width')
            height = meta.get('height')
            if width is None and uploaded_file.name.lower().endswith('.dcm'):
                try:
                    import pydicom
                    uploaded_file.seek(0)
                    ds = pydicom.dcmread(uploaded_file, stop_before_pixels=True, force=True)
                    width = int(getattr(ds, 'Columns', 0) or 0) or None
                    height = int(getattr(ds, 'Rows', 0) or 0) or None
                    uploaded_file.seek(0)
                except Exception:
                    pass
            
            # Step 4: Parse metadata
            metadata = {}
            if request.data.get('metadata'):
                try:
                    import json
                    metadata = json.loads(request.data.get('metadata'))
                except Exception:
                    pass
            
            # Add quality info and pipeline params to metadata
            metadata.update({
                'quality_score': quality_result['quality_score'],
                'quality_issues': quality_result['issues'],
                'quality_metadata': quality_result['metadata'],
                'pipeline': {
                    'preprocess': {'resize': [512, 512], 'normalize': True},
                    'version': 'v1'
                }
            })
            
            # Step 5: Determine patient (from request data or current user)
            patient_user = None
            user_role = getattr(request.user, 'role', '').lower()
            
            if user_role == 'patient':
                # Patient uploading their own image
                patient_user = request.user
            elif user_role == 'dentist':
                # Dentist uploading for a patient (must be assigned to this dentist)
                patient_id = request.data.get('patient_id') or request.data.get('patient')
                if patient_id:
                    try:
                        from django.contrib.auth import get_user_model
                        User = get_user_model()
                        patient_user = User.objects.get(id=patient_id, role='patient')
                        profile = getattr(patient_user, 'profile', None)
                        assigned = getattr(profile, 'assigned_dentist', None) if profile else None
                        if assigned != request.user:
                            return Response(
                                {'error': 'You are not assigned as this patient\'s dentist. Only the assigned dentist can upload images for this patient.'},
                                status=status.HTTP_403_FORBIDDEN
                            )
                    except User.DoesNotExist:
                        return Response(
                            {'error': f'Patient with id {patient_id} not found.'},
                            status=status.HTTP_404_NOT_FOUND
                        )
                    except Exception as e:
                        logger.warning(f"Could not resolve patient {patient_id}: {e}")
            
            # Create the dental image instance (status processing)
            dental_image = DentalImage.objects.create(
                uploader=request.user,
                patient=patient_user,
                filename=uploaded_file.name,
                file=uploaded_file,
                file_size=uploaded_file.size,
                image_type=request.data.get('image_type', 'xray'),
                tooth_region=request.data.get('tooth_region', ''),
                width=width,
                height=height,
                quality_score=quality_result['quality_score'],
                metadata=metadata,
                status='processing'
            )
            
            # Step 6: Thumbnail deferred to background (with diagnosis) for faster response
            # Thumbnail will be created in the background thread or Celery task

            logger.info(f"Image uploaded successfully: ID={dental_image.id}, quality={quality_result['quality_score']}")
            
            # Log audit trail
            AuditLog.objects.create(
                user=request.user,
                action='IMAGE_UPLOAD',
                details=f"Uploaded image: {dental_image.filename} (ID: {dental_image.id})",
                ip_address=self.get_client_ip(request)
            )
            
            # Trigger async diagnosis (Celery preferred, else background thread - never block response)
            try:
                from apps.diagnoses.tasks import process_diagnosis
                process_diagnosis.delay(str(dental_image.id))
                logger.info(f"Queued diagnosis task for image {dental_image.id}")
            except (ImportError, Exception) as e:
                logger.warning(f"Celery unavailable, using background thread: {e}")
                _run_diagnosis_in_background(str(dental_image.id), logger)
            
            return Response(
                {
                    'message': 'Image uploaded successfully and queued for AI analysis',
                    'image': {
                        'id': str(dental_image.id),
                        'filename': dental_image.filename,
                        'file_size': dental_image.file_size,
                        'image_type': dental_image.image_type,
                        'status': dental_image.status,
                        'quality_score': dental_image.quality_score,
                        'quality_status': 'Excellent' if (dental_image.quality_score or 0) > 0.8 else 'Good' if (dental_image.quality_score or 0) > 0.6 else 'Acceptable',
                        'created_at': dental_image.created_at,
                        'thumbnail_url': dental_image.thumbnail.url if dental_image.thumbnail else None,
                    },
                    'quality': quality_result
                },
                status=status.HTTP_201_CREATED
            )
        
        except ValidationError as e:
            logger.warning(f"Validation error in image upload: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            logger.error(f"Unexpected error in image upload: {str(e)}", exc_info=True)
            # Include more details in development
            error_detail = str(e) if settings.DEBUG else 'An unexpected error occurred during image upload. Please try again.'
            return Response(
                {
                    'error': error_detail,
                    'detail': str(e) if settings.DEBUG else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        """Get client IP address from request."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class DentalImageListView(generics.ListAPIView):
    """
    API endpoint for listing dental images.
    
    GET /api/images/
    
    Query parameters:
    - patient: Filter by patient ID
    - status: Filter by processing status
    - image_type: Filter by image type
    """
    serializer_class = DentalImageListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Get filtered queryset based on user role and query parameters."""
        user = self.request.user
        queryset = DentalImage.objects.select_related('patient', 'uploader')
        
        # Filter based on user role
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            queryset = queryset.filter(patient=user)
        elif role == 'dentist':
            # Dentists can see images they uploaded or their assigned patients' images
            queryset = queryset.filter(
                Q(uploader=user) | Q(patient__profile__assigned_dentist=user)
            )
        # Admins can see all images
        
        # Apply query parameter filters
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        image_status = self.request.query_params.get('status')
        if image_status:
            queryset = queryset.filter(status=image_status)
        
        image_type = self.request.query_params.get('image_type')
        if image_type:
            queryset = queryset.filter(image_type=image_type)
        
        return queryset.order_by('-created_at')


class DentalImageDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating, and deleting a dental image.
    
    GET /api/images/{id}/
    PUT/PATCH /api/images/{id}/
    DELETE /api/images/{id}/
    """
    queryset = DentalImage.objects.all()
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrDentist]
    
    def get_serializer_class(self):
        """Return appropriate serializer based on request method."""
        if self.request.method in ['PUT', 'PATCH']:
            return DentalImageUpdateSerializer
        return DentalImageSerializer
    
    def get_queryset(self):
        """Get filtered queryset based on user role."""
        user = self.request.user
        queryset = DentalImage.objects.select_related('patient', 'uploader')
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            return queryset.filter(patient=user)
        elif role == 'dentist':
            return queryset.filter(
                Q(uploader=user) | Q(patient__profile__assigned_dentist=user)
            )

        return queryset


class MyImagesView(generics.ListAPIView):
    """
    API endpoint for getting current user's images.
    
    GET /api/images/my-images/
    """
    serializer_class = DentalImageListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Get images for the current user."""
        user = self.request.user
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            return DentalImage.objects.filter(patient=user).order_by('-created_at')
        elif role == 'dentist':
            return DentalImage.objects.filter(uploader=user).order_by('-created_at')
        
        # Admins see all recent images
        return DentalImage.objects.all().order_by('-created_at')[:50]


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def image_statistics(request: Request) -> Response:
    """
    Get statistics about dental images.
    
    GET /api/images/statistics/
    """
    user = request.user
    
    # Base queryset based on user role
    role_norm = (getattr(user, 'role', '') or '').lower()
    if role_norm == 'patient':
        queryset = DentalImage.objects.filter(patient=user)
    elif role_norm == 'dentist':
        queryset = DentalImage.objects.filter(
            Q(uploader=user) | Q(patient__profile__assigned_dentist=user)
        )
    else:
        queryset = DentalImage.objects.all()
    
    # Calculate statistics based on lowercase enums used in model
    total_images = queryset.count()
    pending_images = queryset.filter(status='uploaded').count()
    processing_images = queryset.filter(status='processing').count()
    completed_images = queryset.filter(status='processed').count()
    failed_images = queryset.filter(status='failed').count()
    
    # Images by type (using lowercase keys)
    images_by_type = {
        'xray': queryset.filter(image_type='xray').count(),
        'intraoral': queryset.filter(image_type='intraoral').count(),
        'panoramic': queryset.filter(image_type='panoramic').count(),
        'cbct': queryset.filter(image_type='cbct').count(),
    }
    
    return Response({
        'total_images': total_images,
        'by_status': {
            'uploaded': pending_images,
            'processing': processing_images,
            'processed': completed_images,
            'failed': failed_images,
        },
        'by_type': images_by_type,
    })
