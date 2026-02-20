from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DiagnosticReportViewSet, ReportTemplateViewSet

router = DefaultRouter()
router.register(r'diagnostic-reports', DiagnosticReportViewSet, basename='diagnostic-report')
router.register(r'templates', ReportTemplateViewSet, basename='report-template')

urlpatterns = [
    path('', include(router.urls)),
]
