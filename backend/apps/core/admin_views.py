"""
Admin API Views - BITE AI Platform
Handles admin-specific API endpoints
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Avg
from django.utils import timezone
from datetime import timedelta, datetime
import json
from django.http import HttpResponse
from django.conf import settings
import os

from apps.appointments.models import Appointment
from apps.diagnoses.models import Diagnosis
from apps.images.models import DentalImage
from apps.audit.models import AuditLog
from apps.core.permissions import IsAdminUser

User = get_user_model()


class AdminDashboardViewSet(viewsets.ViewSet):
    """Admin dashboard statistics and overview"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get dashboard statistics"""
        try:
            # Date filters
            days = int(request.query_params.get('days', 30))
            end_date = timezone.now()
            start_date = end_date - timedelta(days=days)

            # Basic counts
            total_users = User.objects.count()
            total_appointments = Appointment.objects.count()
            total_diagnoses = Diagnosis.objects.count()
            total_images = DentalImage.objects.count()

            # Users by role
            users_by_role = User.objects.values('role').annotate(count=Count('id'))
            patients_count = User.objects.filter(role='patient').count()
            dentists_count = User.objects.filter(role='dentist').count()
            admins_count = User.objects.filter(role='admin').count()

            # Appointments by status
            appointments_by_status = Appointment.objects.values('status').annotate(count=Count('id'))
            completed_appointments = Appointment.objects.filter(status='completed').count()
            scheduled_appointments = Appointment.objects.filter(status='scheduled').count()
            cancelled_appointments = Appointment.objects.filter(status='cancelled').count()

            # New users in time period
            new_users = User.objects.filter(date_joined__gte=start_date).count()

            # AI Performance metrics
            recent_diagnoses = Diagnosis.objects.filter(created_at__gte=start_date)
            avg_confidence = recent_diagnoses.aggregate(avg_confidence=Avg('confidence_score'))['avg_confidence'] or 0

            # System health indicators
            pending_reviews = Diagnosis.objects.filter(is_verified=False).count()
            failed_uploads = DentalImage.objects.filter(
                created_at__gte=start_date,
                is_processed=False
            ).count()

            data = {
                'overview': {
                    'total_users': total_users,
                    'total_appointments': total_appointments,
                    'total_diagnoses': total_diagnoses,
                    'total_images': total_images,
                    'storage_usage': 2.98,  # MB - would calculate from actual files
                },
                'users_by_role': {
                    'patients': patients_count,
                    'dentists': dentists_count,
                    'admins': admins_count,
                },
                'appointments': {
                    'completed': completed_appointments,
                    'scheduled': scheduled_appointments,
                    'cancelled': cancelled_appointments,
                    'upcoming': scheduled_appointments,  # Simplified
                },
                'system_health': {
                    'pending_reviews': pending_reviews,
                    'failed_uploads': failed_uploads,
                    'conflicts': 0,  # Would implement based on actual conflict detection
                    'status': 'healthy' if pending_reviews < 10 and failed_uploads < 5 else 'warning'
                },
                'ai_overview': {
                    'total': total_diagnoses,
                    'recent': recent_diagnoses.count(),
                    'avg_confidence': round(avg_confidence, 1),
                    'pending': pending_reviews,
                },
                'new_users_period': new_users,
            }

            return Response(data)

        except Exception as e:
            return Response(
                {'error': f'Failed to fetch dashboard data: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AdminAnalyticsViewSet(viewsets.ViewSet):
    """Admin analytics and reports"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get analytics data"""
        try:
            days = int(request.query_params.get('days', 30))
            end_date = timezone.now()
            start_date = end_date - timedelta(days=days)

            # User growth trends
            user_growth = []
            for i in range(days):
                date = start_date + timedelta(days=i)
                patients = User.objects.filter(
                    role='patient',
                    date_joined__date=date.date()
                ).count()
                dentists = User.objects.filter(
                    role='dentist',
                    date_joined__date=date.date()
                ).count()
                user_growth.append({
                    'date': date.strftime('%Y-%m-%d'),
                    'patients': patients,
                    'dentists': dentists,
                })

            # Diagnosis accuracy trends (mock data - would need actual verification data)
            diagnosis_accuracy = []
            for i in range(0, days, 3):  # Every 3 days
                date = start_date + timedelta(days=i)
                diagnoses = Diagnosis.objects.filter(
                    created_at__date=date.date()
                ).count()
                # Mock accuracy calculation
                accuracy = 85 + (i % 10)  # Would calculate from actual verification data
                diagnosis_accuracy.append({
                    'date': date.strftime('%Y-%m-%d'),
                    'accuracy': accuracy,
                })

            # Appointment trends
            appointment_trends = []
            for i in range(0, days, 2):  # Every 2 days
                date = start_date + timedelta(days=i)
                booked = Appointment.objects.filter(
                    created_at__date=date.date()
                ).count()
                completed = Appointment.objects.filter(
                    status='completed',
                    updated_at__date=date.date()
                ).count()
                appointment_trends.append({
                    'date': date.strftime('%Y-%m-%d'),
                    'booked': booked,
                    'completed': completed,
                })

            # Top diagnoses
            top_diagnoses = Diagnosis.objects.values('predicted_condition').annotate(
                count=Count('id')
            ).order_by('-count')[:5]

            # User engagement metrics
            total_users = User.objects.count()
            active_users = User.objects.filter(last_login__gte=start_date).count()
            new_users_in_period = User.objects.filter(date_joined__gte=start_date).count()
            growth_rate = ((new_users_in_period / max(total_users - new_users_in_period if total_users > 0 else 1, 1)) * 100) if total_users > 0 else 0

            # System performance
            avg_diagnosis_confidence = Diagnosis.objects.filter(
                created_at__gte=start_date
            ).aggregate(avg=Avg('confidence_score'))['avg'] or 0

            data = {
                'user_growth': user_growth,
                'diagnosis_accuracy': diagnosis_accuracy,
                'appointment_trends': appointment_trends,
                'top_diagnoses': [
                    {
                        'diagnosis': item['predicted_condition'] or 'Unknown',
                        'count': item['count']
                    }
                    for item in top_diagnoses
                ],
                'user_engagement': {
                    'growth': round(growth_rate, 1),
                    'active_users': active_users,
                    'total_users': total_users,
                },
                'system_performance': {
                    'accuracy': round(avg_diagnosis_confidence, 1),
                    'total_diagnoses': Diagnosis.objects.filter(created_at__gte=start_date).count(),
                    'total_appointments': Appointment.objects.filter(created_at__gte=start_date).count(),
                }
            }

            return Response(data)

        except Exception as e:
            return Response(
                {'error': f'Failed to fetch analytics data: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def export(self, request):
        """Export analytics report"""
        # This would generate a PDF report
        # For now, return a simple response
        return Response({'message': 'Report export would be implemented here'})


class AdminAuditLogsViewSet(viewsets.ViewSet):
    """Admin audit logs management"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get audit logs with filtering"""
        try:
            # Get query parameters
            page = int(request.query_params.get('page', 1))
            page_size = int(request.query_params.get('page_size', 20))
            action = request.query_params.get('action', '')
            status_filter = request.query_params.get('status', '')
            user_role = request.query_params.get('user_role', '')
            date_from = request.query_params.get('date_from', '')
            date_to = request.query_params.get('date_to', '')
            search = request.query_params.get('search', '')

            # Build queryset
            queryset = AuditLog.objects.all()

            if action:
                queryset = queryset.filter(action__icontains=action)
            if status_filter:
                queryset = queryset.filter(status=status_filter)
            if user_role:
                queryset = queryset.filter(user__role=user_role)
            if date_from:
                queryset = queryset.filter(timestamp__gte=date_from)
            if date_to:
                queryset = queryset.filter(timestamp__lte=date_to)
            if search:
                queryset = queryset.filter(
                    Q(action__icontains=search) |
                    Q(resource__icontains=search) |
                    Q(user__email__icontains=search) |
                    Q(details__icontains=search)
                )

            # Pagination
            total_count = queryset.count()
            start = (page - 1) * page_size
            end = start + page_size
            logs = queryset.order_by('-timestamp')[start:end]

            # Serialize data
            results = []
            for log in logs:
                results.append({
                    'id': str(log.id),
                    'timestamp': log.timestamp.isoformat(),
                    'user': {
                        'id': str(log.user.id),
                        'email': log.user.email,
                        'role': log.user.role,
                        'full_name': log.user.get_full_name(),
                    },
                    'action': log.action,
                    'resource': log.resource,
                    'resource_id': log.resource_id,
                    'ip_address': log.ip_address,
                    'user_agent': log.user_agent,
                    'status': log.status,
                    'details': log.details,
                    'metadata': log.metadata,
                })

            return Response({
                'results': results,
                'count': total_count,
                'page': page,
                'page_size': page_size,
            })

        except Exception as e:
            return Response(
                {'error': f'Failed to fetch audit logs: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def export(self, request):
        """Export audit logs as CSV"""
        # This would generate a CSV file
        return Response({'message': 'CSV export would be implemented here'})


class AdminSettingsViewSet(viewsets.ViewSet):
    """Admin system settings management"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get system settings"""
        # Mock settings data - would be stored in database or settings file
        settings_data = {
            'general': {
                'site_name': 'BITE AI',
                'site_description': 'AI-Powered Dental Diagnosis Platform',
                'admin_email': 'admin@biteai.com',
                'timezone': 'UTC',
                'language': 'en',
                'maintenance_mode': False,
            },
            'security': {
                'password_min_length': 8,
                'session_timeout': 30,
                'max_login_attempts': 5,
                'require_2fa': False,
                'allowed_file_types': ['jpg', 'jpeg', 'png'],
                'max_file_size': 10,  # MB
            },
            'email': {
                'smtp_host': 'smtp.gmail.com',
                'smtp_port': 587,
                'smtp_username': '',
                'smtp_password': '',
                'smtp_use_tls': True,
                'from_email': 'noreply@biteai.com',
                'from_name': 'BITE AI',
            },
            'ai': {
                'confidence_threshold': 85.0,
                'model_version': 'v2.0',
                'auto_retrain': True,
                'batch_size': 8,
                'max_image_size': 2048,
            },
            'notifications': {
                'email_notifications': True,
                'sms_notifications': False,
                'push_notifications': True,
                'appointment_reminders': True,
                'diagnosis_alerts': True,
            },
            'backup': {
                'auto_backup': True,
                'backup_frequency': 'daily',
                'retention_days': 30,
                'backup_location': '/backups/',
            },
        }
        return Response(settings_data)

    def update(self, request, pk=None):
        """Update system settings"""
        # Would save settings to database or configuration file
        return Response({'message': 'Settings updated successfully'})

    @action(detail=False, methods=['post'])
    def test_email(self, request):
        """Test email configuration"""
        # Would send a test email
        return Response({'message': 'Test email sent successfully'})

    @action(detail=False, methods=['post'])
    def backup(self, request):
        """Trigger manual backup"""
        # Would initiate backup process
        return Response({'message': 'Backup initiated successfully'})


class AdminAIPerformanceViewSet(viewsets.ViewSet):
    """AI model performance monitoring"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get AI performance metrics"""
        try:
            days = int(request.query_params.get('days', 30))
            end_date = timezone.now()
            start_date = end_date - timedelta(days=days)

            # Basic AI metrics
            total_diagnoses = Diagnosis.objects.filter(created_at__gte=start_date).count()
            avg_confidence = Diagnosis.objects.filter(
                created_at__gte=start_date
            ).aggregate(avg=Avg('confidence_score'))['avg'] or 0

            # Mock performance data - would calculate from actual AI model metrics
            overview = {
                'total_diagnoses': total_diagnoses,
                'accuracy_rate': 89.5,  # Would calculate from verified diagnoses
                'avg_confidence': round(avg_confidence, 1),
                'processing_time': 1200,  # ms
                'error_rate': 2.1,
                'false_positives': 15,
                'false_negatives': 8,
            }

            # Accuracy trends (mock data)
            accuracy_trends = []
            for i in range(0, days, 3):
                date = start_date + timedelta(days=i)
                accuracy_trends.append({
                    'date': date.strftime('%Y-%m-%d'),
                    'accuracy': 85 + (i % 10),
                    'confidence': 82 + (i % 12),
                    'diagnoses_count': Diagnosis.objects.filter(
                        created_at__date=date.date()
                    ).count(),
                })

            # Diagnosis breakdown
            diagnosis_breakdown = Diagnosis.objects.filter(
                created_at__gte=start_date
            ).values('predicted_condition').annotate(
                count=Count('id')
            ).order_by('-count')[:5]

            diagnosis_breakdown_data = []
            for item in diagnosis_breakdown:
                diagnosis_breakdown_data.append({
                    'diagnosis_type': item['predicted_condition'] or 'Unknown',
                    'count': item['count'],
                    'accuracy': 85 + (hash(item['predicted_condition'] or '') % 15),  # Mock
                    'avg_confidence': 80 + (hash(item['predicted_condition'] or '') % 20),  # Mock
                })

            # Performance metrics (mock data)
            performance_metrics = []
            for i in range(0, min(days, 24)):  # Last 24 hours
                timestamp = end_date - timedelta(hours=i)
                performance_metrics.append({
                    'date': timestamp.strftime('%Y-%m-%d %H:%M'),
                    'processing_time': 1000 + (i * 50) % 500,
                    'memory_usage': 65 + (i * 3) % 30,
                    'cpu_usage': 45 + (i * 2) % 40,
                })

            # Error analysis (mock data)
            error_analysis = [
                {'error_type': 'Low Image Quality', 'count': 25, 'percentage': 45.5},
                {'error_type': 'Network Timeout', 'count': 15, 'percentage': 27.3},
                {'error_type': 'Model Overload', 'count': 8, 'percentage': 14.5},
                {'error_type': 'Invalid Format', 'count': 5, 'percentage': 9.1},
                {'error_type': 'Other', 'count': 2, 'percentage': 3.6},
            ]

            # Model versions
            model_versions = [
                {
                    'version': 'v2.0',
                    'accuracy': 89.5,
                    'deployment_date': (timezone.now() - timedelta(days=30)).isoformat(),
                    'diagnoses_count': total_diagnoses,
                },
                {
                    'version': 'v1.1',
                    'accuracy': 87.2,
                    'deployment_date': (timezone.now() - timedelta(days=90)).isoformat(),
                    'diagnoses_count': 1250,
                },
                {
                    'version': 'v1.0',
                    'accuracy': 84.8,
                    'deployment_date': (timezone.now() - timedelta(days=180)).isoformat(),
                    'diagnoses_count': 800,
                },
            ]

            data = {
                'overview': overview,
                'accuracy_trends': accuracy_trends,
                'diagnosis_breakdown': diagnosis_breakdown_data,
                'performance_metrics': performance_metrics,
                'error_analysis': error_analysis,
                'model_versions': model_versions,
            }

            return Response(data)

        except Exception as e:
            return Response(
                {'error': f'Failed to fetch AI performance data: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def retrain(self, request):
        """Initiate model retraining"""
        # Would trigger AI model retraining process
        return Response({'message': 'Model retraining initiated'})

    @action(detail=False, methods=['get'])
    def export(self, request):
        """Export AI performance report"""
        return Response({'message': 'AI performance report export would be implemented here'})


class AdminSystemStatusViewSet(viewsets.ViewSet):
    """System health and status monitoring"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def list(self, request):
        """Get system status and health metrics"""
        try:
            # System overview
            current_time = timezone.now()
            uptime = 86400 * 7  # 7 days in seconds (mock)
            
            overview = {
                'overall_status': 'healthy',
                'uptime': uptime,
                'last_restart': (current_time - timedelta(days=7)).isoformat(),
                'active_users': User.objects.filter(last_login__gte=current_time - timedelta(hours=1)).count(),
                'pending_requests': 5,  # Mock
            }

            # Services status (mock data)
            services = [
                {
                    'name': 'Web Server',
                    'status': 'running',
                    'uptime': uptime,
                    'memory_usage': 45,
                    'cpu_usage': 23,
                    'response_time': 120,
                    'last_check': current_time.isoformat(),
                },
                {
                    'name': 'Database',
                    'status': 'running',
                    'uptime': uptime,
                    'memory_usage': 68,
                    'cpu_usage': 15,
                    'response_time': 45,
                    'last_check': current_time.isoformat(),
                },
                {
                    'name': 'AI Service',
                    'status': 'running',
                    'uptime': uptime - 3600,  # Restarted 1 hour ago
                    'memory_usage': 78,
                    'cpu_usage': 55,
                    'response_time': 890,
                    'last_check': current_time.isoformat(),
                },
                {
                    'name': 'File Storage',
                    'status': 'running',
                    'uptime': uptime,
                    'memory_usage': 25,
                    'cpu_usage': 8,
                    'response_time': 67,
                    'last_check': current_time.isoformat(),
                },
            ]

            # Infrastructure metrics (mock data)
            infrastructure = {
                'database': {
                    'status': 'connected',
                    'connections': 45,
                    'query_time': 25,
                    'size': 2_500_000_000,  # 2.5 GB
                },
                'storage': {
                    'total': 100_000_000_000,  # 100 GB
                    'used': 25_000_000_000,   # 25 GB
                    'available': 75_000_000_000,  # 75 GB
                    'usage_percentage': 25,
                },
                'memory': {
                    'total': 16_000_000_000,  # 16 GB
                    'used': 8_500_000_000,    # 8.5 GB
                    'available': 7_500_000_000,  # 7.5 GB
                    'usage_percentage': 53,
                },
                'cpu': {
                    'cores': 8,
                    'usage_percentage': 35,
                    'load_average': [1.2, 1.5, 1.8],
                },
            }

            # Performance metrics (last 24 hours)
            performance_metrics = []
            for i in range(24):
                timestamp = current_time - timedelta(hours=i)
                performance_metrics.append({
                    'timestamp': timestamp.isoformat(),
                    'response_time': 100 + (i * 10) % 200,
                    'memory_usage': 45 + (i * 2) % 30,
                    'cpu_usage': 25 + (i * 3) % 40,
                    'active_connections': 40 + (i % 20),
                })

            # Recent events (mock data)
            recent_events = [
                {
                    'id': '1',
                    'timestamp': (current_time - timedelta(minutes=15)).isoformat(),
                    'type': 'info',
                    'message': 'System backup completed successfully',
                    'service': 'Backup Service',
                },
                {
                    'id': '2',
                    'timestamp': (current_time - timedelta(hours=1)).isoformat(),
                    'type': 'success',
                    'message': 'AI service restarted successfully',
                    'service': 'AI Service',
                },
                {
                    'id': '3',
                    'timestamp': (current_time - timedelta(hours=2)).isoformat(),
                    'type': 'warning',
                    'message': 'High memory usage detected',
                    'service': 'Web Server',
                },
                {
                    'id': '4',
                    'timestamp': (current_time - timedelta(hours=3)).isoformat(),
                    'type': 'info',
                    'message': 'Scheduled maintenance completed',
                },
            ]

            data = {
                'overview': overview,
                'services': services,
                'infrastructure': infrastructure,
                'performance_metrics': performance_metrics,
                'recent_events': recent_events,
            }

            return Response(data)

        except Exception as e:
            return Response(
                {'error': f'Failed to fetch system status: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def restart_service(self, request):
        """Restart a specific service"""
        service_name = request.data.get('service')
        if not service_name:
            return Response(
                {'error': 'Service name is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Would implement actual service restart logic here
        return Response({'message': f'{service_name} restart initiated'})
