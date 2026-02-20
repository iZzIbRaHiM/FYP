import warnings
import pytest

# Early, targeted suppression for unfixable third-party deprecations under Python 3.13+
warnings.filterwarnings(
    "ignore",
    message=r".*pkgutil\.find_loader.*is deprecated.*",
    category=DeprecationWarning,
)
warnings.filterwarnings(
    "ignore",
    category=DeprecationWarning,
    module=r"django_filters(\..*)?",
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

# Unblock DB access for all tests (including import time) to support legacy tests
@pytest.fixture(autouse=True, scope="session")
def _enable_db_access_globally(django_db_blocker):
    django_db_blocker.unblock()
    yield
    django_db_blocker.restore()

# Enable DB access for all tests by default (redundant but harmless for function scope)
@pytest.fixture(autouse=True)
def enable_db_access_for_all_tests(db):
    pass
