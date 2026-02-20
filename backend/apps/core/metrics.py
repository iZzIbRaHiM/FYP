"""
Prometheus metrics endpoint for Django backend.
"""
from django.http import HttpResponse
try:
    from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
except Exception:  # pragma: no cover
    generate_latest = None
    CONTENT_TYPE_LATEST = 'text/plain; version=0.0.4; charset=utf-8'


def metrics_view(request):
    """Return Prometheus metrics. If client lib missing, return 501."""
    if generate_latest is None:
        return HttpResponse('prometheus_client not installed', status=501, content_type='text/plain')
    return HttpResponse(generate_latest(), content_type=CONTENT_TYPE_LATEST)
