"""
Backend diagnostic to surface Django compilation/config errors.
"""
import os
import sys
import traceback

print("\n=== Python & Package Check ===")
print(f"Python: {sys.version}")

mods = [
    ("django", "get_version"),
    ("rest_framework", None),
    ("rest_framework_simplejwt", None),
    ("corsheaders", None),
    ("django_filters", None),
]
for m, attr in mods:
    try:
        mod = __import__(m)
        ver = getattr(mod, attr)() if attr and hasattr(mod, attr) else getattr(mod, "__version__", "OK")
        print(f"{m}: {ver}")
    except Exception as e:
        print(f"{m}: ERROR -> {e}")

print("\n=== Django Settings Import ===")
try:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "bite_ai.settings")
    import django
    django.setup()
    from django.conf import settings
    print("Settings loaded: DJANGO_SETTINGS_MODULE=bite_ai.settings")
    print(f"DEBUG={settings.DEBUG}, ALLOWED_HOSTS={settings.ALLOWED_HOSTS}")
except Exception as e:
    print("SETTINGS ERROR:", e)
    traceback.print_exc()
    sys.exit(1)

print("\n=== Django System Checks ===")
from django.core.management import call_command
from io import StringIO
out = StringIO()
try:
    call_command("check", stdout=out, stderr=out, verbosity=2)
    print(out.getvalue() or "No issues found by 'check'.")
except SystemExit:
    print(out.getvalue())
except Exception as e:
    print("CHECK ERROR:", e)
    traceback.print_exc()

print("\n=== Migrations (dry-run) ===")
out = StringIO()
try:
    call_command("makemigrations", "--check", "--dry-run", stdout=out, stderr=out)
    print(out.getvalue() or "No pending migrations.")
except SystemExit:
    print(out.getvalue())
except Exception as e:
    print("MAKEMIGRATIONS ERROR:", e)

print("\n=== Showmigrations ===")
out = StringIO()
try:
    call_command("showmigrations", stdout=out, stderr=out)
    print(out.getvalue())
except Exception as e:
    print("SHOWMIGRATIONS ERROR:", e)

print("\n=== URLConf Smoke Test ===")
try:
    from django.urls import get_resolver
    resolver = get_resolver()
    print(f"Loaded URL patterns: {len(resolver.url_patterns)}")
except Exception as e:
    print("URL ERROR:", e)

print("\nDiagnostics complete.\n")
