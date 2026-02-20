"""
Admin dashboard views and statistics endpoints.
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from django.db.models import Count, Q, Avg, Sum
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from datetime import timedelta

from apps.accounts.models import User
from apps.appointments.models import Appointment
from apps.diagnoses.models import Diagnosis
from apps.images.models import DentalImage
from apps.reports.models import DiagnosticReport


class IsAdminUser(permissions.BasePermission):
    """
    Custom permission to only allow admin users.
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'admin'


@api_view(['GET'])
@permission_classes([IsAdminUser])
def dashboard_stats(request):
    """
    Get comprehensive dashboard statistics for admin users.
    """
    # Date range filtering
    days = int(request.query_params.get('days', 30))
    start_date = timezone.now() - timedelta(days=days)
    
    # User Statistics
    total_users = User.objects.count()
    users_by_role = User.objects.values('role').annotate(count=Count('id'))
    new_users = User.objects.filter(created_at__gte=start_date).count()
    
    # Appointment Statistics
    total_appointments = Appointment.objects.count()
    appointments_by_status = Appointment.objects.values('status').annotate(count=Count('id'))
    recent_appointments = Appointment.objects.filter(created_at__gte=start_date).count()
    
    upcoming_appointments = Appointment.objects.filter(
        appointment_date__gte=timezone.now().date(),
        status__in=['scheduled', 'confirmed']
    ).count()
    
    # Diagnosis Statistics
    total_diagnoses = Diagnosis.objects.count()
    diagnoses_by_severity = Diagnosis.objects.values('severity').annotate(count=Count('id'))
    recent_diagnoses = Diagnosis.objects.filter(created_at__gte=start_date).count()
    avg_confidence = Diagnosis.objects.aggregate(Avg('confidence_score'))['confidence_score__avg']
    
    # Image Statistics
    total_images = DentalImage.objects.count()
    recent_images = DentalImage.objects.filter(created_at__gte=start_date).count()
    images_by_type = DentalImage.objects.values('image_type').annotate(count=Count('id'))
    
    # Report Statistics
    total_reports = DiagnosticReport.objects.count()
    reports_by_status = DiagnosticReport.objects.values('status').annotate(count=Count('id'))
    recent_reports = DiagnosticReport.objects.filter(created_at__gte=start_date).count()
    
    # Activity Trends (last 30 days)
    daily_appointments = Appointment.objects.filter(
        created_at__gte=timezone.now() - timedelta(days=30)
    ).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')
    
    daily_diagnoses = Diagnosis.objects.filter(
        created_at__gte=timezone.now() - timedelta(days=30)
    ).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')
    
    return Response({
        'overview': {
            'total_users': total_users,
            'total_appointments': total_appointments,
            'total_diagnoses': total_diagnoses,
            'total_images': total_images,
            'total_reports': total_reports,
        },
        'users': {
            'by_role': list(users_by_role),
            'new_users_count': new_users,
        },
        'appointments': {
            'by_status': list(appointments_by_status),
            'recent_count': recent_appointments,
            'upcoming_count': upcoming_appointments,
        },
        'diagnoses': {
            'by_severity': list(diagnoses_by_severity),
            'recent_count': recent_diagnoses,
            'average_confidence': round(avg_confidence, 2) if avg_confidence else 0,
        },
        'images': {
            'by_type': list(images_by_type),
            'recent_count': recent_images,
        },
        'reports': {
            'by_status': list(reports_by_status),
            'recent_count': recent_reports,
        },
        'trends': {
            'daily_appointments': list(daily_appointments),
            'daily_diagnoses': list(daily_diagnoses),
        },
        'period_days': days,
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def user_activity(request):
    """
    Get detailed user activity statistics.
    """
    days = int(request.query_params.get('days', 30))
    start_date = timezone.now() - timedelta(days=days)
    
    # Active users (users who logged in or performed actions)
    active_patients = User.objects.filter(
        role='patient',
        last_login__gte=start_date
    ).count()
    
    active_dentists = User.objects.filter(
        role='dentist',
        last_login__gte=start_date
    ).count()
    
    # Top dentists by appointments
    top_dentists = User.objects.filter(
        role='dentist'
    ).annotate(
        appointment_count=Count('dentist_appointments')
    ).order_by('-appointment_count')[:10].values(
        'id', 'first_name', 'last_name', 'email', 'appointment_count'
    )
    
    # Top patients by appointments
    top_patients = User.objects.filter(
        role='patient'
    ).annotate(
        appointment_count=Count('patient_appointments')
    ).order_by('-appointment_count')[:10].values(
        'id', 'first_name', 'last_name', 'email', 'appointment_count'
    )
    
    return Response({
        'active_users': {
            'patients': active_patients,
            'dentists': active_dentists,
        },
        'top_dentists': list(top_dentists),
        'top_patients': list(top_patients),
        'period_days': days,
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def system_health(request):
    """
    Get system health metrics.
    """
    # Check for pending reviews
    pending_diagnoses = Diagnosis.objects.filter(status='PENDING_REVIEW').count()
    
    # Check for errors or issues
    failed_uploads = DentalImage.objects.filter(
        upload_status='failed'
    ).count() if hasattr(DentalImage, 'upload_status') else 0
    
    # Check appointment conflicts
    # (appointments at same time for same dentist)
    from django.db.models import Count
    potential_conflicts = Appointment.objects.values(
        'dentist', 'appointment_date', 'appointment_time'
    ).annotate(
        count=Count('id')
    ).filter(count__gt=1).count()
    
    # Storage usage (if tracking)
    total_image_size = DentalImage.objects.aggregate(
        total=Sum('file_size')
    )['total'] if hasattr(DentalImage, 'file_size') else 0
    
    return Response({
        'pending_reviews': pending_diagnoses,
        'failed_uploads': failed_uploads,
        'appointment_conflicts': potential_conflicts,
        'storage': {
            'total_images_mb': round((total_image_size or 0) / (1024 * 1024), 2)
        },
        'status': 'healthy' if pending_diagnoses < 100 and failed_uploads == 0 else 'needs_attention'
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def dentist_dashboard(request):
    """
    Get dashboard statistics for dentist users.
    """
    if request.user.role != 'dentist':
        return Response(
            {'error': 'This endpoint is only for dentists'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    days = int(request.query_params.get('days', 30))
    start_date = timezone.now() - timedelta(days=days)
    
    dentist = request.user
    
    # Appointment statistics
    total_appointments = Appointment.objects.filter(dentist=dentist).count()
    upcoming = Appointment.objects.filter(
        dentist=dentist,
        appointment_date__gte=timezone.now().date(),
        status__in=['scheduled', 'confirmed']
    ).count()
    
    recent_appointments = Appointment.objects.filter(
        dentist=dentist,
        created_at__gte=start_date
    ).count()
    
    # Patient statistics
    total_patients = User.objects.filter(
        patient_appointments__dentist=dentist
    ).distinct().count()
    
    # Report statistics
    total_reports = DiagnosticReport.objects.filter(dentist=dentist).count()
    pending_reports = DiagnosticReport.objects.filter(
        dentist=dentist,
        status='draft'
    ).count()
    
    # Consultation notes
    from apps.appointments.consultation_models import ConsultationNote
    total_notes = ConsultationNote.objects.filter(dentist=dentist).count()
    recent_notes = ConsultationNote.objects.filter(
        dentist=dentist,
        created_at__gte=start_date
    ).count()
    
    # Today's appointments
    todays_appointments = Appointment.objects.filter(
        dentist=dentist,
        appointment_date=timezone.now().date()
    ).select_related('patient').order_by('appointment_time').values(
        'id', 'appointment_time', 'appointment_type', 'status',
        'patient__first_name', 'patient__last_name'
    )
    
    return Response({
        'appointments': {
            'total': total_appointments,
            'upcoming': upcoming,
            'recent': recent_appointments,
            'today': list(todays_appointments),
        },
        'patients': {
            'total': total_patients,
        },
        'reports': {
            'total': total_reports,
            'pending': pending_reports,
        },
        'consultation_notes': {
            'total': total_notes,
            'recent': recent_notes,
        },
        'period_days': days,
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def patient_dashboard(request):
    """
    Get dashboard statistics for patient users.
    """
    if request.user.role != 'patient':
        return Response(
            {'error': 'This endpoint is only for patients'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    patient = request.user
    
    # Appointment statistics
    total_appointments = Appointment.objects.filter(patient=patient).count()
    upcoming = Appointment.objects.filter(
        patient=patient,
        appointment_date__gte=timezone.now().date(),
        status__in=['scheduled', 'confirmed']
    ).order_by('appointment_date', 'appointment_time')[:5].values(
        'id', 'appointment_date', 'appointment_time', 'appointment_type',
        'dentist__first_name', 'dentist__last_name'
    )
    
    past_appointments = Appointment.objects.filter(
        patient=patient,
        appointment_date__lt=timezone.now().date()
    ).count()
    
    # Image statistics
    total_images = DentalImage.objects.filter(patient=patient).count()
    recent_images = DentalImage.objects.filter(
        patient=patient
    ).order_by('-created_at')[:3].values(
        'id', 'image_type', 'created_at'
    )
    
    # Diagnosis statistics
    total_diagnoses = Diagnosis.objects.filter(
        image__patient=patient
    ).count()
    
    # Report statistics
    total_reports = DiagnosticReport.objects.filter(patient=patient).count()
    recent_reports = DiagnosticReport.objects.filter(
        patient=patient
    ).order_by('-report_date')[:3].values(
        'id', 'report_title', 'report_date', 'status'
    )
    
    # Consultation notes
    from apps.appointments.consultation_models import ConsultationNote
    total_notes = ConsultationNote.objects.filter(
        patient=patient,
        shared_with_patient=True
    ).count()
    
    return Response({
        'appointments': {
            'total': total_appointments,
            'past': past_appointments,
            'upcoming': list(upcoming),
        },
        'images': {
            'total': total_images,
            'recent': list(recent_images),
        },
        'diagnoses': {
            'total': total_diagnoses,
        },
        'reports': {
            'total': total_reports,
            'recent': list(recent_reports),
        },
        'consultation_notes': {
            'total': total_notes,
        },
    })
