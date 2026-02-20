#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys
import warnings

# Apply focused warning filters as early as possible so they also affect app imports
warnings.filterwarnings(
    "ignore",
    category=DeprecationWarning,
    module=r"django_filters(\..*)?",
)
warnings.filterwarnings(
    "ignore",
    message=r".*pkgutil\.find_loader.*is deprecated.*",
    category=DeprecationWarning,
)
warnings.filterwarnings(
    "ignore",
    category=DeprecationWarning,
    module=r"amqp\.serialization",
)
warnings.filterwarnings(
    "ignore",
    category=DeprecationWarning,
    module=r"celery\.events\..*",
)
warnings.filterwarnings(
    "ignore",
    category=DeprecationWarning,
    module=r"pytz\.tzinfo",
)
warnings.filterwarnings(
    "ignore",
    message=r"ast\.NameConstant is deprecated.*",
    category=DeprecationWarning,
)


def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
