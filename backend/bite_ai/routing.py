"""
Main WebSocket routing configuration.
Combines all WebSocket URL patterns from different apps.
"""
from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application

# Import WebSocket URL patterns
from apps.notifications.routing import websocket_urlpatterns

application = ProtocolTypeRouter({
    # HTTP protocol (Django handles this)
    "http": get_asgi_application(),
    
    # WebSocket protocol
    "websocket": AllowedHostsOriginValidator(
        AuthMiddlewareStack(
            URLRouter(
                websocket_urlpatterns
            )
        )
    ),
})
