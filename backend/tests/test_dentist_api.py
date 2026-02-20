"""
Tests for dentist list and serializer (pytest-compatible).
"""
import json
import pytest
from django.contrib.auth import get_user_model
from apps.accounts.serializers import UserSerializer

User = get_user_model()


@pytest.mark.django_db
def test_dentist_queryset_and_serializer():
    # Seed a dentist if none exists
    dentist, _ = User.objects.get_or_create(
        email='pytest.dentist2@example.com',
        defaults={
            'username': 'pytest_dentist2',
            'first_name': 'Doc',
            'last_name': 'Tester',
            'role': 'dentist',
            'is_active': True,
        },
    )

    dentists = User.objects.filter(role='dentist', is_active=True).order_by('first_name', 'last_name')
    assert dentists.count() >= 1

    serializer = UserSerializer(dentists, many=True)
    data = serializer.data
    assert isinstance(data, list)
    assert len(data) >= 1

    # Ensure fields presence in first item
    first = data[0]
    assert 'email' in first
    assert 'id' in first


@pytest.mark.django_db
def test_dentist_serializer_json_serializable():
    dentists = User.objects.filter(role='dentist', is_active=True)
    serializer = UserSerializer(dentists, many=True)
    json.dumps(serializer.data, default=str)
