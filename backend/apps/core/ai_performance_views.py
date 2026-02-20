"""
AI Performance ViewSet - BITE AI Platform
Provides AI performance metrics dashboard for administrators
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from django.core.cache import cache
from django.utils import timezone
from django.db.models import Avg, Count, Q, Sum
from datetime import timedelta
import csv
from django.http import HttpResponse

from apps.core.optimized_viewsets import ReadOnlyOptimizedViewSet
from apps.core.ai_performance_models import (
    AIModelVersion,
    AIPerformanceByCondition,
    AIConfidenceDistribution,
    AIRetrainingLog,
    DentistFeedbackStats,
    AISystemMetrics
)
from apps.core.ai_performance_serializers import (
    AIModelVersionSerializer,
    AIPerformanceByConditionSerializer,
    AIConfidenceDistributionSerializer,
    AIRetrainingLogSerializer,
    DentistFeedbackStatsSerializer,
    AISystemMetricsSerializer,
    AIPerformanceDashboardSerializer
)


class AIPerformanceViewSet(ReadOnlyOptimizedViewSet):
    """
    ViewSet for AI Performance Metrics (M20 - AI Performance Dashboard)
    
    Provides comprehensive AI model performance data including:
    - Overall system performance
    - Model version comparison
    - Performance by condition
    - Confidence distribution
    - False positive/negative analysis
    - Dentist feedback statistics
    - Processing performance metrics
    - Retraining history
    """
    
    permission_classes = [IsAdminUser]
    serializer_class = AIModelVersionSerializer
    queryset = AIModelVersion.objects.all()
    cache_timeout = 600  # 10 minutes for AI metrics
    
    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """
        FR20.1-FR20.8: Get complete AI performance dashboard
        
        Returns all metrics needed for the M20 dashboard in a single optimized call
        """
        cache_key = 'ai_performance_dashboard'
        cached_data = cache.get(cache_key)
        
        if cached_data:
            return Response(cached_data)
        
        # Get active model
        active_model = AIModelVersion.objects.filter(is_active=True).first()
        
        if not active_model:
            return Response(
                {'error': 'No active AI model found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get previous model for comparison
        previous_models = AIModelVersion.objects.filter(
            created_at__lt=active_model.created_at
        ).order_by('-created_at')[:2]
        
        model_comparison = [active_model] + list(previous_models)
        
        # Get performance by condition
        performance_by_condition = AIPerformanceByCondition.objects.filter(
            model_version=active_model
        ).select_related('model_version')
        
        # Get confidence distribution
        confidence_distribution = AIConfidenceDistribution.objects.filter(
            model_version=active_model
        ).order_by('range_start')
        
        # Get FP/FN trends (last 30 days)
        thirty_days_ago = timezone.now() - timedelta(days=30)
        fp_fn_trends = self._calculate_fp_fn_trends(thirty_days_ago)
        
        # Get latest dentist feedback stats
        dentist_feedback = DentistFeedbackStats.objects.filter(
            model_version=active_model
        ).order_by('-period_end').first()
        
        # Get latest system metrics
        system_metrics = AISystemMetrics.objects.order_by('-recorded_at').first()
        
        # Get retraining history (last 10 events)
        retraining_history = AIRetrainingLog.objects.select_related(
            'model_version', 'initiated_by'
        ).order_by('-started_at')[:10]
        
        # Calculate summary statistics
        summary = self._calculate_summary(active_model, performance_by_condition)
        
        # Serialize all data
        dashboard_data = {
            'active_model': AIModelVersionSerializer(active_model).data,
            'model_comparison': AIModelVersionSerializer(model_comparison, many=True).data,
            'performance_by_condition': AIPerformanceByConditionSerializer(
                performance_by_condition, many=True
            ).data,
            'confidence_distribution': AIConfidenceDistributionSerializer(
                confidence_distribution, many=True
            ).data,
            'fp_fn_trends': fp_fn_trends,
            'dentist_feedback': DentistFeedbackStatsSerializer(dentist_feedback).data if dentist_feedback else None,
            'system_metrics': AISystemMetricsSerializer(system_metrics).data if system_metrics else None,
            'retraining_history': AIRetrainingLogSerializer(retraining_history, many=True).data,
            'summary': summary,
            'cached': False,
            'generated_at': timezone.now().isoformat()
        }
        
        # Cache the dashboard data
        cache.set(cache_key, dashboard_data, self.cache_timeout)
        
        return Response(dashboard_data)
    
    @action(detail=False, methods=['post'])
    def export_dashboard(self, request):
        """
        FR20.9: Export AI performance dashboard as CSV
        
        Allows administrators to export the dashboard for stakeholder communications
        """
        # Get dashboard data
        dashboard_response = self.dashboard(request)
        dashboard_data = dashboard_response.data
        
        # Create CSV response
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="ai_performance_{timezone.now().strftime("%Y%m%d")}.csv"'
        
        writer = csv.writer(response)
        
        # Write overall performance
        writer.writerow(['AI Performance Dashboard Export'])
        writer.writerow([f'Generated: {timezone.now().strftime("%Y-%m-%d %H:%M:%S")}'])
        writer.writerow([])
        
        # Active model info
        active_model = dashboard_data['active_model']
        writer.writerow(['Active Model Information'])
        writer.writerow(['Version', 'Accuracy', 'Precision', 'Recall', 'F1 Score'])
        writer.writerow([
            active_model['version'],
            f"{active_model['accuracy']:.2%}",
            f"{active_model['precision']:.2%}",
            f"{active_model['recall']:.2%}",
            f"{active_model['f1_score']:.2%}"
        ])
        writer.writerow([])
        
        # Performance by condition
        writer.writerow(['Performance by Condition'])
        writer.writerow(['Condition', 'Accuracy', 'Precision', 'Recall', 'F1 Score', 'Samples'])
        for perf in dashboard_data['performance_by_condition']:
            writer.writerow([
                perf['condition_type_display'],
                f"{perf['accuracy']:.2%}",
                f"{perf['precision']:.2%}",
                f"{perf['recall']:.2%}",
                f"{perf['f1_score']:.2%}",
                perf['total_samples']
            ])
        writer.writerow([])
        
        # System metrics
        if dashboard_data['system_metrics']:
            metrics = dashboard_data['system_metrics']
            writer.writerow(['System Performance Metrics'])
            writer.writerow(['Metric', 'Value'])
            writer.writerow(['Average Processing Time', f"{metrics['avg_processing_time_ms']}ms"])
            writer.writerow(['Uptime', f"{metrics['uptime_percentage']:.2f}%"])
            writer.writerow(['Error Rate', f"{metrics['error_rate']:.2%}"])
            writer.writerow(['Success Rate', f"{metrics['success_rate']:.2f}%"])
        
        return response
    
    @action(detail=False, methods=['get'])
    def model_versions(self, request):
        """Get all model versions with performance metrics"""
        versions = AIModelVersion.objects.all()
        serializer = AIModelVersionSerializer(versions, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def version_detail(self, request, pk=None):
        """Get detailed performance for a specific model version"""
        version = self.get_object()
        
        data = {
            'model': AIModelVersionSerializer(version).data,
            'performance_by_condition': AIPerformanceByConditionSerializer(
                version.condition_performance.all(), many=True
            ).data,
            'confidence_distribution': AIConfidenceDistributionSerializer(
                version.confidence_distribution.all(), many=True
            ).data,
            'retraining_logs': AIRetrainingLogSerializer(
                version.retraining_logs.all()[:5], many=True
            ).data
        }
        
        return Response(data)
    
    def _calculate_fp_fn_trends(self, start_date):
        """Calculate false positive/negative trends over time"""
        # Get models deployed since start_date
        models = AIModelVersion.objects.filter(
            deployed_at__gte=start_date
        ).order_by('deployed_at')
        
        trends = {
            'dates': [],
            'false_positive_rates': [],
            'false_negative_rates': []
        }
        
        for model in models:
            if model.deployed_at:
                trends['dates'].append(model.deployed_at.strftime('%Y-%m-%d'))
                trends['false_positive_rates'].append(model.false_positive_rate)
                trends['false_negative_rates'].append(model.false_negative_rate)
        
        return trends
    
    def _calculate_summary(self, active_model, performance_by_condition):
        """Calculate summary statistics for the dashboard"""
        
        # Average performance across all conditions
        avg_accuracy = performance_by_condition.aggregate(
            Avg('accuracy')
        )['accuracy__avg'] or 0
        
        # Find best and worst performing conditions
        best_condition = performance_by_condition.order_by('-accuracy').first()
        worst_condition = performance_by_condition.order_by('accuracy').first()
        
        # Total samples analyzed (sum)
        total_samples = performance_by_condition.aggregate(
            total=Sum('total_samples')
        )['total'] or 0
        
        return {
            'overall_accuracy': active_model.accuracy,
            'avg_condition_accuracy': avg_accuracy,
            'best_performing_condition': {
                'type': best_condition.get_condition_type_display() if best_condition else 'N/A',
                'accuracy': best_condition.accuracy if best_condition else 0
            },
            'worst_performing_condition': {
                'type': worst_condition.get_condition_type_display() if worst_condition else 'N/A',
                'accuracy': worst_condition.accuracy if worst_condition else 0
            },
            'total_samples_analyzed': total_samples,
            'model_version': active_model.version,
            'model_age_days': (timezone.now() - active_model.created_at).days if active_model.created_at else 0
        }


class AIRetrainingViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing AI model retraining
    FR20.8: Retraining history log
    """
    
    permission_classes = [IsAdminUser]
    serializer_class = AIRetrainingLogSerializer
    queryset = AIRetrainingLog.objects.select_related('model_version', 'initiated_by')
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filter by status if provided
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        return queryset
