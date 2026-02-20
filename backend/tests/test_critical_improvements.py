"""
Comprehensive test script for all critical improvements.
Tests security, notifications, image validation, and appointments.
"""
import logging
import io
import pytest
import uuid
from datetime import timedelta, time
from django.utils import timezone
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.conf import settings
from PIL import Image

from apps.core.throttling import AccountLockout
from apps.core.validators import validate_password, validate_uploaded_file
from apps.notifications.services import notification_service
from apps.appointments.services import AppointmentService
from apps.images.utils import validate_image_quality, preprocess_image

User = get_user_model()

# Configure logging minimal
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


class _TestSuite:
    """Internal suite runner (not collected as tests)."""
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.errors = []

    def run_test(self, name, test_func):
        try:
            test_func()
            self.passed += 1
            return True
        except Exception as e:
            self.failed += 1
            self.errors.append((name, str(e)))
            raise

    # Security
    def test_account_lockout(self):
        # Validate DRF throttle configuration for account lockout
        assert 'DEFAULT_THROTTLE_RATES' in settings.REST_FRAMEWORK
        rates = settings.REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']
        assert 'account_lockout' in rates
        assert isinstance(rates['account_lockout'], str) and rates['account_lockout']
        lockout = AccountLockout()
        assert getattr(lockout, 'scope', None) == 'account_lockout'
        # get_rate should resolve to configured string like '3/hour'
        assert lockout.get_rate() == rates['account_lockout']

    def test_password_validation(self):
        from django.core.exceptions import ValidationError
        invalid_passwords = [
            ('short', 'too short'),
            ('alllowercase123!', 'no uppercase'),
            ('ALLUPPERCASE123!', 'no lowercase'),
            ('NoSpecialChar123', 'no special character'),
            ('NoDigits!@#', 'no digits'),
        ]
        for pwd, _ in invalid_passwords:
            with pytest.raises(ValidationError):
                validate_password(pwd)
        validate_password('ValidPassword123!')

    def test_file_validation(self):
        from django.core.exceptions import ValidationError
        img = Image.new('RGB', (100, 100), color='red')
        img_bytes = io.BytesIO()
        img.save(img_bytes, format='JPEG')
        img_bytes.seek(0)
        valid_file = SimpleUploadedFile('test.jpg', img_bytes.read(), content_type='image/jpeg')
        validate_uploaded_file(valid_file)
        invalid_file = SimpleUploadedFile('test.exe', b'fake', content_type='application/x-msdownload')
        with pytest.raises(ValidationError):
            validate_uploaded_file(invalid_file)

    # Notifications
    def test_notification_service(self):
        user, _ = User.objects.get_or_create(
            email='test.notification@example.com',
            defaults={'username': 'testnotification', 'first_name': 'Test', 'last_name': 'User', 'role': 'patient'}
        )
        notification = notification_service.send_notification(
            user_id=str(user.id), title='Test Notification', message='This is a test notification',
            notification_type='system', priority='normal'
        )
        assert notification is not None and not notification.is_read
        success = notification_service.mark_as_read(str(notification.id), str(user.id))
        assert success
        assert notification_service.get_unread_count(str(user.id)) == 0

    def test_appointment_notifications(self):
        user, _ = User.objects.get_or_create(
            email='test.appointment.notif@example.com',
            defaults={'username': 'testappointmentnotif', 'role': 'patient'}
        )
        appt_id = str(uuid.uuid4())
        notification = notification_service.send_appointment_notification(
            user_id=str(user.id), appointment_id=appt_id,
            title='Appointment Reminder', message='Your appointment is tomorrow', priority='high'
        )
        assert notification is not None and notification.notification_type == 'appointment'

    # Images
    def test_image_quality_validation(self):
        good_image = Image.new('RGB', (512, 512), color='white')
        is_valid, issues = validate_image_quality(good_image)
        assert is_valid
        small_image = Image.new('RGB', (100, 100), color='white')
        is_valid, issues = validate_image_quality(small_image)
        assert not is_valid

    def test_image_preprocessing(self):
        original = Image.new('RGB', (512, 512), color='blue')
        processed = preprocess_image(original)
        assert processed is not None and processed.mode == 'RGB' and processed.size == (512, 512)

    # Appointments
    def test_appointment_service(self):
        patient, _ = User.objects.get_or_create(email='test.patient@example.com', defaults={'username': 'testpatient', 'role': 'patient'})
        dentist, _ = User.objects.get_or_create(email='test.dentist@example.com', defaults={'username': 'testdentist', 'role': 'dentist'})
        service = AppointmentService()
        tomorrow = (timezone.now() + timedelta(days=1)).date()
        appointment_time = time(14, 0)
        # Use create_appointment according to service API
        appointment = service.create_appointment(
            patient=patient,
            dentist=dentist,
            date=tomorrow,
            time=appointment_time,
            appointment_type='checkup',
            duration_minutes=60,
        )
        assert appointment is not None and appointment.status in ('scheduled', 'confirmed', 'rescheduled')
        # Conflicts should now exist for same time
        is_available, conflicts = service.check_availability(dentist, tomorrow, appointment_time, duration=60)
        assert not is_available and conflicts.exists()

    def test_available_slots(self):
        dentist, _ = User.objects.get_or_create(email='test.dentist.slots@example.com', defaults={'username': 'testdentistslots', 'role': 'dentist'})
        service = AppointmentService()
        tomorrow = (timezone.now() + timedelta(days=1)).date()
        slots = service.get_available_slots(dentist, tomorrow)
        assert isinstance(slots, list) and len(slots) > 0


@pytest.mark.django_db
def test_critical_improvements_suite():
    suite = _TestSuite()
    # Run each test as sub-steps; pytest will show assertion errors naturally
    suite.test_account_lockout()
    suite.test_password_validation()
    suite.test_file_validation()
    suite.test_notification_service()
    suite.test_appointment_notifications()
    suite.test_image_quality_validation()
    suite.test_image_preprocessing()
    suite.test_appointment_service()
    suite.test_available_slots()
