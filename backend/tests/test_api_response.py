#!/usr/bin/env python
"""Test API response for appointments (pytest-compatible)."""
import pytest
from rest_framework.test import APIRequestFactory, force_authenticate
from apps.appointments.views import AppointmentViewSet
from django.contrib.auth import get_user_model

User = get_user_model()


@pytest.mark.django_db
def test_appointments_list_as_patient():
    factory = APIRequestFactory()

    # Ensure a patient user exists
    patient, _ = User.objects.get_or_create(
        email='pytest.patient@example.com',
        defaults={
            'username': 'pytest_patient',
            'first_name': 'Py',
            'last_name': 'Test',
            'role': 'patient',
            'is_active': True,
        },
    )

    request = factory.get('/api/appointments/appointments/')
    force_authenticate(request, user=patient)

    view = AppointmentViewSet.as_view({'get': 'list'})
    response = view(request)

    assert response.status_code == 200


@pytest.mark.django_db
def test_appointments_list_as_dentist():
    factory = APIRequestFactory()

    # Ensure a dentist user exists
    dentist, _ = User.objects.get_or_create(
        email='pytest.dentist@example.com',
        defaults={
            'username': 'pytest_dentist',
            'first_name': 'Doc',
            'last_name': 'Test',
            'role': 'dentist',
            'is_active': True,
        },
    )

    request = factory.get('/api/appointments/appointments/')
    force_authenticate(request, user=dentist)

    view = AppointmentViewSet.as_view({'get': 'list'})
    response = view(request)

    # Depending on permissions, dentists may get a 200 with filtered results
    assert response.status_code in (200, 403)
