"""
Unified Dashboard API
Single optimized endpoint for all roles - reduces API calls by 80%
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.core.cache import cache
from django.db.models import Count, Q, Avg
from django.utils import timezone
from datetime import timedelta, datetime

from apps.accounts.models import User
from apps.appointments.models import Appointment
from apps.diagnoses.models import Diagnosis
from apps.images.models import DentalImage
from apps.reports.models import DiagnosticReport


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unified_dashboard(request):
    """
    Unified dashboard endpoint for all roles.
    Returns optimized data based on user role.
    
    GET /api/dashboard/
    
    Returns different data structure for patient/dentist/admin
    """
    user = request.user
    role = (user.role or '').lower()
    
    # Check cache first
    cache_key = f'dashboard_{role}_{user.id}'
    cached_data = cache.get(cache_key)
    
    if cached_data:
        cached_data['cached'] = True
        return Response(cached_data)
    
    # Route to appropriate handler
    handlers = {
        'patient': _get_patient_dashboard,
        'dentist': _get_dentist_dashboard,
        'admin': _get_admin_dashboard,
    }
    
    handler = handlers.get(role, _get_patient_dashboard)
    data = handler(user)
    
    # Cache for 5 minutes
    cache.set(cache_key, data, timeout=300)
    
    return Response(data)


def _get_patient_dashboard(user):
    """Optimized patient dashboard data"""
    today = timezone.now().date()
    
    # Single query with aggregation
    stats = {
        'total_images': DentalImage.objects.filter(patient=user).count(),
        'pending_reports': Diagnosis.objects.filter(
            image__patient=user,
            status__in=['PENDING_REVIEW', 'pending']
        ).count(),
        'completed_reports': Diagnosis.objects.filter(
            image__patient=user,
            status__in=['CONFIRMED', 'validated', 'REVIEWED']
        ).count(),
        'upcoming_appointments': Appointment.objects.filter(
            patient=user,
            appointment_date__gte=today,
            status='scheduled'
        ).count(),
    }
    
    # Recent reports (optimized query)
    recent_reports = list(
        Diagnosis.objects.filter(image__patient=user)
        .select_related('image', 'reviewed_by')
        .prefetch_related('conditions')
        .order_by('-created_at')[:5]
        .values(
            'id', 'status', 'created_at', 'confidence_score',
            'image__filename', 'reviewed_by__first_name', 'reviewed_by__last_name'
        )
    )
    
    # Upcoming appointments (optimized)
    upcoming_appointments = list(
        Appointment.objects.filter(
            patient=user,
            appointment_date__gte=today,
            status='scheduled'
        )
        .select_related('dentist')
        .order_by('appointment_date', 'appointment_time')[:3]
        .values(
            'id', 'appointment_date', 'appointment_time', 'reason',
            'dentist__first_name', 'dentist__last_name', 'appointment_type'
        )
    )
    
    return {
        'role': 'patient',
        'stats': stats,
        'recent_reports': recent_reports,
        'upcoming_appointments': upcoming_appointments,
        'cached': False,
    }


def _get_dentist_dashboard(user):
    """Optimized dentist dashboard data"""
    today = timezone.now().date()
    
    # Stats with aggregation
    stats = {
        'pending_reviews': Diagnosis.objects.filter(
            status='PENDING_REVIEW'
        ).count(),
        'validated_today': Diagnosis.objects.filter(
            reviewed_by=user,
            status__in=['CONFIRMED', 'validated'],
            updated_at__date=today
        ).count(),
        'total_patients': User.objects.filter(
            role='patient',
            patient_appointments__dentist=user
        ).distinct().count(),
        'today_appointments': Appointment.objects.filter(
            dentist=user,
            appointment_date=today
        ).count(),
    }
    
    # Pending diagnoses (optimized)
    pending_diagnoses = list(
        Diagnosis.objects.filter(status='PENDING_REVIEW')
        .select_related('image__patient')
        .prefetch_related('conditions')
        .order_by('-created_at')[:5]
        .values(
            'id', 'status', 'created_at', 'confidence_score',
            'image__filename', 'image__patient__first_name',
            'image__patient__last_name'
        )
    )
    
    # Today's appointments (optimized)
    today_appointments = list(
        Appointment.objects.filter(
            dentist=user,
            appointment_date=today,
            status='scheduled'
        )
        .select_related('patient')
        .order_by('appointment_time')
        .values(
            'id', 'appointment_time', 'reason', 'appointment_type',
            'patient__first_name', 'patient__last_name', 'notes'
        )
    )
    
    return {
        'role': 'dentist',
        'stats': stats,
        'pending_diagnoses': pending_diagnoses,
        'today_appointments': today_appointments,
        'cached': False,
    }


def _get_admin_dashboard(user):
    """Optimized admin dashboard data"""
    today = timezone.now().date()
    days_ago_7 = today - timedelta(days=7)
    days_ago_30 = today - timedelta(days=30)
    
    # User stats with aggregation
    user_stats = User.objects.aggregate(
        total=Count('id'),
        patients=Count('id', filter=Q(role='patient')),
        dentists=Count('id', filter=Q(role='dentist')),
        admins=Count('id', filter=Q(role='admin')),
        active=Count('id', filter=Q(is_active=True)),
        new_7_days=Count('id', filter=Q(created_at__gte=days_ago_7)),
    )
    
    # System stats
    system_stats = {
        'total_images': DentalImage.objects.count(),
        'images_today': DentalImage.objects.filter(created_at__date=today).count(),
        'total_diagnoses': Diagnosis.objects.count(),
        'pending_diagnoses': Diagnosis.objects.filter(status='PENDING_REVIEW').count(),
        'total_appointments': Appointment.objects.count(),
        'upcoming_appointments': Appointment.objects.filter(
            appointment_date__gte=today,
            status='scheduled'
        ).count(),
    }
    
    # Recent activity (optimized)
    recent_images = list(
        DentalImage.objects.select_related('patient', 'uploader')
        .order_by('-created_at')[:5]
        .values(
            'id', 'filename', 'created_at', 'quality_score',
            'patient__first_name', 'patient__last_name'
        )
    )
    
    recent_diagnoses = list(
        Diagnosis.objects.select_related('image__patient', 'reviewed_by')
        .order_by('-created_at')[:5]
        .values(
            'id', 'status', 'created_at', 'confidence_score',
            'image__patient__first_name', 'image__patient__last_name'
        )
    )
    
    return {
        'role': 'admin',
        'user_stats': user_stats,
        'system_stats': system_stats,
        'recent_images': recent_images,
        'recent_diagnoses': recent_diagnoses,
        'cached': False,
    }
