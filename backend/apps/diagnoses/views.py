"""
Views for the diagnoses app.
Handles diagnosis retrieval, review, and management.
"""
from typing import Any
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.request import Request
from rest_framework.response import Response
from django.db.models import Q, Count
from django.contrib.auth import get_user_model

from .models import Diagnosis, DiagnosisCondition
from .serializers import (
    DiagnosisSerializer,
    DiagnosisListSerializer,
    DiagnosisReviewSerializer,
    DiagnosisConditionSerializer,
)
from .permissions import CanViewDiagnosis, CanReviewDiagnosis
from apps.audit.models import log_user_action

User = get_user_model()


class DiagnosisListView(generics.ListAPIView):
    """
    API endpoint for listing diagnoses.
    
    GET /api/diagnoses/
    
    Query parameters:
    - patient: Filter by patient ID
    - status: Filter by review status
    - severity: Filter by severity
    - min_confidence: Filter by minimum confidence score
    """
    serializer_class = DiagnosisListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Get filtered queryset based on user role and query parameters."""
        user = self.request.user
        queryset = Diagnosis.objects.select_related(
            'image',
            'image__patient',
            'image__patient__profile',
            'reviewed_by'
        )
        
        # Filter based on user role (normalized)
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            queryset = queryset.filter(image__patient=user)
        elif role == 'dentist':
            # Dentists see: (1) images they uploaded, (2) their assigned patients, (3) patients with no assigned dentist (pool)
            queryset = queryset.filter(
                Q(image__uploader=user)
                | Q(image__patient__profile__assigned_dentist=user)
                | Q(image__patient__profile__assigned_dentist__isnull=True)
            ).filter(image__patient__isnull=False)  # Must have a patient
        # Admins can see all diagnoses
        
        # Apply query parameter filters
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(image__patient_id=patient_id)
        
        diagnosis_status = self.request.query_params.get('status')
        if diagnosis_status:
            queryset = queryset.filter(status=diagnosis_status)
        
        severity = self.request.query_params.get('severity')
        if severity:
            queryset = queryset.filter(severity=severity)
        
        min_confidence = self.request.query_params.get('min_confidence')
        if min_confidence:
            try:
                queryset = queryset.filter(confidence_score__gte=float(min_confidence))
            except ValueError:
                pass
        
        return queryset.order_by('-created_at')


class DiagnosisDetailView(generics.RetrieveAPIView):
    """
    API endpoint for retrieving a diagnosis.
    
    GET /api/diagnoses/{id}/
    """
    queryset = Diagnosis.objects.all()
    serializer_class = DiagnosisSerializer
    permission_classes = [permissions.IsAuthenticated, CanViewDiagnosis]
    
    def get_queryset(self):
        """Get filtered queryset based on user role."""
        user = self.request.user
        queryset = Diagnosis.objects.select_related(
            'image',
            'image__patient',
            'reviewed_by'
        ).prefetch_related('conditions')
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            return queryset.filter(image__patient=user)
        elif role == 'dentist':
            return queryset.filter(
                Q(image__uploader=user) | Q(image__patient__profile__assigned_dentist=user)
            )
        
        return queryset


class DiagnosisReviewView(generics.UpdateAPIView):
    """
    API endpoint for reviewing a diagnosis.
    
    PUT/PATCH /api/diagnoses/{id}/review/
    {
        "status": "CONFIRMED",
        "review_notes": "Diagnosis confirmed. Recommend immediate treatment."
    }
    """
    queryset = Diagnosis.objects.all()
    serializer_class = DiagnosisReviewSerializer
    permission_classes = [permissions.IsAuthenticated, CanReviewDiagnosis]
    
    def get_queryset(self):
        """Get queryset for dentists and admins only."""
        user = self.request.user
        queryset = Diagnosis.objects.all()
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'dentist':
            return queryset.filter(
                Q(image__uploader=user) | Q(image__patient__profile__assigned_dentist=user)
            )
        
        return queryset
    
    def perform_update(self, serializer):
        instance = serializer.save()
        # Audit review action
        request = getattr(self, 'request', None)
        try:
            if request and request.user.is_authenticated:
                log_user_action(
                    user=request.user,
                    action='DIAGNOSIS_REVIEW',
                    resource='Diagnosis',
                    resource_id=str(instance.id),
                    ip_address=request.META.get('REMOTE_ADDR'),
                    user_agent=request.META.get('HTTP_USER_AGENT'),
                    details=f"Status set to {instance.status}"
                )
        except Exception:
            pass
        return instance


class PendingDiagnosesView(generics.ListAPIView):
    """
    API endpoint for getting pending diagnoses that need review.
    
    GET /api/diagnoses/pending/
    """
    serializer_class = DiagnosisListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Get pending diagnoses based on user role."""
        user = self.request.user
        queryset = Diagnosis.objects.filter(status='PENDING_REVIEW')
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'dentist':
            return queryset.filter(
                Q(image__uploader=user) | Q(image__patient__profile__assigned_dentist=user)
            ).order_by('-created_at')
        elif role == 'admin':
            return queryset.order_by('-created_at')
        
        # Patients cannot access this endpoint
        return Diagnosis.objects.none()


class MyDiagnosesView(generics.ListAPIView):
    """
    API endpoint for getting current user's diagnoses.
    
    GET /api/diagnoses/my-diagnoses/
    """
    serializer_class = DiagnosisListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Get diagnoses for the current user."""
        user = self.request.user
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            return Diagnosis.objects.filter(
                image__patient=user
            ).order_by('-created_at')
        elif role == 'dentist':
            return Diagnosis.objects.filter(
                image__uploader=user
            ).order_by('-created_at')
        
        # Admins see all recent diagnoses
        return Diagnosis.objects.all().order_by('-created_at')[:50]


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def diagnosis_statistics(request: Request) -> Response:
    """
    Get statistics about diagnoses.
    
    GET /api/diagnoses/statistics/
    """
    user = request.user
    role = (getattr(user, 'role', '') or '').lower()

    # Base queryset based on user role
    if role == 'patient':
        queryset = Diagnosis.objects.filter(image__patient=user)
    elif role == 'dentist':
        queryset = Diagnosis.objects.filter(
            Q(image__uploader=user) | Q(image__patient__profile__assigned_dentist=user)
        )
    else:
        queryset = Diagnosis.objects.all()
    
    # Calculate statistics
    total_diagnoses = queryset.count()
    pending_review = queryset.filter(status='PENDING_REVIEW').count()
    reviewed = queryset.filter(status='REVIEWED').count()
    confirmed = queryset.filter(status='CONFIRMED').count()
    rejected = queryset.filter(status='REJECTED').count()
    
    # Diagnoses by severity
    by_severity = {
        'normal': queryset.filter(severity='NORMAL').count(),
        'mild': queryset.filter(severity='MILD').count(),
        'moderate': queryset.filter(severity='MODERATE').count(),
        'severe': queryset.filter(severity='SEVERE').count(),
    }
    
    # Average confidence score
    from django.db.models import Avg
    avg_confidence = queryset.aggregate(Avg('confidence_score'))['confidence_score__avg'] or 0
    
    # Most common diagnoses
    from django.db.models import Count
    common_diagnoses = list(
        queryset.values('primary_diagnosis')
        .annotate(count=Count('id'))
        .order_by('-count')[:5]
    )
    
    return Response({
        'total_diagnoses': total_diagnoses,
        'by_status': {
            'pending_review': pending_review,
            'reviewed': reviewed,
            'confirmed': confirmed,
            'rejected': rejected,
        },
        'by_severity': by_severity,
        'average_confidence': round(avg_confidence, 2),
        'common_diagnoses': common_diagnoses,
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, CanViewDiagnosis])
def diagnosis_conditions(request: Request, pk: int) -> Response:
    """
    Get all conditions for a specific diagnosis.
    
    GET /api/diagnoses/{id}/conditions/
    """
    try:
        diagnosis = Diagnosis.objects.get(pk=pk)
        
        # Check permissions
        user = request.user
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient' and diagnosis.image.patient != user:
            return Response(
                {'error': 'You do not have permission to view this diagnosis.'},
                status=status.HTTP_403_FORBIDDEN
            )
        elif role == 'dentist':
            patient = diagnosis.image.patient
            assigned = getattr(patient.profile, 'assigned_dentist', None) if patient and getattr(patient, 'profile', None) else None
            if not (diagnosis.image.uploader == user or assigned == user):
                return Response(
                    {'error': 'You do not have permission to view this diagnosis.'},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        conditions = diagnosis.conditions.all()
        serializer = DiagnosisConditionSerializer(conditions, many=True)
        
        return Response(serializer.data)
    
    except Diagnosis.DoesNotExist:
        return Response(
            {'error': 'Diagnosis not found.'},
            status=status.HTTP_404_NOT_FOUND
        )
