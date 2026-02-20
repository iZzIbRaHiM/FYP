"""
ASGI config for bite_ai project.

It exposes the ASGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/asgi/
"""

import os
from django.core.asgi import get_asgi_application

# Set Django settings before importing anything else
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')

# Initialize Django ASGI application early to ensure the AppRegistry
# is populated before importing code that may import ORM models.
django_asgi_app = get_asgi_application()

# Now import the routing module which uses Django models
from bite_ai.routing import application

# Export the application
# The routing.py file already defines the full ASGI application
# with both HTTP and WebSocket support
