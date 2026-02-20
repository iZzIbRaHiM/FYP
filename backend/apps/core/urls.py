"""
Admin API URLs - BITE AI Platform
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.core.admin_views import (
    AdminDashboardViewSet,
    AdminAnalyticsViewSet,
    AdminAuditLogsViewSet,
    AdminSettingsViewSet,
    AdminAIPerformanceViewSet,
    AdminSystemStatusViewSet,
)
from apps.core.dashboard_api import unified_dashboard
from apps.core.ai_performance_views import AIPerformanceViewSet, AIRetrainingViewSet

router = DefaultRouter()
router.register(r'dashboard', AdminDashboardViewSet, basename='admin-dashboard')
router.register(r'analytics', AdminAnalyticsViewSet, basename='admin-analytics')
router.register(r'audit-logs', AdminAuditLogsViewSet, basename='admin-audit-logs')
router.register(r'settings', AdminSettingsViewSet, basename='admin-settings')
router.register(r'ai-performance', AdminAIPerformanceViewSet, basename='admin-ai-performance')
router.register(r'system-status', AdminSystemStatusViewSet, basename='admin-system-status')

# M20 - AI Performance Metrics Dashboard
router.register(r'ai-metrics', AIPerformanceViewSet, basename='ai-metrics')
router.register(r'ai-retraining', AIRetrainingViewSet, basename='ai-retraining')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/unified/', unified_dashboard, name='unified-dashboard'),
]
