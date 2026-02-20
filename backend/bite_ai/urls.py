"""
URL configuration for bite_ai project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from apps.core.metrics import metrics_view

def api_root(request):
    """Root API endpoint with welcome message and available endpoints"""
    return JsonResponse({
        'message': 'Welcome to BITE AI API',
        'version': '1.0.0',
        'status': 'running',
        'endpoints': {
            'admin': '/admin/',
            'admin_api': '/api/admin/',
            'accounts': '/api/accounts/',
            'images': '/api/images/',
            'diagnoses': '/api/diagnoses/',
            'appointments': '/api/appointments/',
            'reports': '/api/reports/',
            'messaging': '/api/messaging/',
            'medical_history': '/api/medical-history/',
            'notifications': '/api/notifications/',
        },
        'documentation': 'Visit /admin/ for admin panel or use the frontend at http://localhost:3000'
    })

urlpatterns = [
    # Root endpoint
    path('', api_root, name='api-root'),

    # Metrics
    path('metrics', metrics_view, name='metrics'),
    
    # Admin
    path('admin/', admin.site.urls),

    # API schema & docs
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    
    # API endpoints
    path('api/admin/', include('apps.core.urls')),
    path('api/accounts/', include('apps.accounts.urls')),
    path('api/images/', include('apps.images.urls')),
    path('api/diagnoses/', include('apps.diagnoses.urls')),
    path('api/appointments/', include('apps.appointments.urls')),
    path('api/feedback/', include('apps.feedback.urls')),
    path('api/reports/', include('apps.reports.urls')),
    path('api/messaging/', include('apps.messaging.urls')),
    path('api/medical-history/', include('apps.medical_history.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
