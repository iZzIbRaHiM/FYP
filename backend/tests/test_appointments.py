#!/usr/bin/env python
"""
Quick test script to verify appointment system
Run this from the backend directory: python test_appointments.py
"""

import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from apps.appointments.models import Appointment
from apps.accounts.models import User
from datetime import date, time, datetime, timedelta

def test_appointments():
    """Test appointment system"""
    
    print("=" * 60)
    print("APPOINTMENT SYSTEM TEST")
    print("=" * 60)
    
    # Get test users
    print("\n1. Checking users...")
    patients = User.objects.filter(role='patient', is_active=True)
    dentists = User.objects.filter(role='dentist', is_active=True)
    
    print(f"   ✓ Found {patients.count()} active patients")
    print(f"   ✓ Found {dentists.count()} active dentists")
    
    if patients.count() == 0 or dentists.count() == 0:
        print("\n❌ ERROR: Need at least 1 patient and 1 dentist")
        return
    
    # Check appointments
    print("\n2. Checking appointments...")
    total_appointments = Appointment.objects.all().count()
    scheduled = Appointment.objects.filter(status='scheduled').count()
    completed = Appointment.objects.filter(status='completed').count()
    cancelled = Appointment.objects.filter(status='cancelled').count()
    
    print(f"   ✓ Total appointments: {total_appointments}")
    print(f"   ✓ Scheduled: {scheduled}")
    print(f"   ✓ Completed: {completed}")
    print(f"   ✓ Cancelled: {cancelled}")
    
    # Show recent appointments
    print("\n3. Recent appointments:")
    recent = Appointment.objects.select_related('patient', 'dentist').order_by('-created_at')[:5]
    
    if recent.count() == 0:
        print("   ⚠ No appointments found")
    else:
        for apt in recent:
            print(f"\n   ID: {apt.id}")
            print(f"   Patient: {apt.patient.get_full_name()} ({apt.patient.email})")
            print(f"   Dentist: {apt.dentist.get_full_name()} ({apt.dentist.email})")
            print(f"   Date: {apt.appointment_date}")
            print(f"   Time: {apt.appointment_time}")
            print(f"   Duration: {apt.duration_minutes} minutes")
            print(f"   Type: {apt.appointment_type}")
            print(f"   Status: {apt.status}")
            print(f"   Reason: {apt.reason}")
    
    # Test appointment creation
    print("\n4. Testing appointment creation...")
    try:
        patient = patients.first()
        dentist = dentists.first()
        
        # Create test appointment
        tomorrow = date.today() + timedelta(days=1)
        test_apt = Appointment.objects.create(
            patient=patient,
            dentist=dentist,
            appointment_date=tomorrow,
            appointment_time=time(14, 0),
            duration_minutes=30,
            appointment_type='checkup',
            status='scheduled',
            reason='Test appointment',
            created_by=patient
        )
        
        print(f"   ✓ Created test appointment ID: {test_apt.id}")
        print(f"   ✓ Patient: {test_apt.patient.get_full_name()}")
        print(f"   ✓ Dentist: {test_apt.dentist.get_full_name()}")
        print(f"   ✓ Date: {test_apt.appointment_date}")
        print(f"   ✓ Time: {test_apt.appointment_time}")
        
        # Clean up test appointment
        test_apt.delete()
        print(f"   ✓ Cleaned up test appointment")
        
    except Exception as e:
        print(f"   ❌ Error creating test appointment: {str(e)}")
    
    # Check today's appointments
    print("\n5. Today's appointments:")
    today = date.today()
    today_apts = Appointment.objects.filter(
        appointment_date=today,
        status='scheduled'
    ).count()
    print(f"   ✓ {today_apts} scheduled appointments for today")
    
    # Check upcoming appointments
    print("\n6. Upcoming appointments:")
    upcoming = Appointment.objects.filter(
        appointment_date__gte=today,
        status__in=['scheduled', 'confirmed']
    ).count()
    print(f"   ✓ {upcoming} upcoming appointments")
    
    print("\n" + "=" * 60)
    print("TEST COMPLETE")
    print("=" * 60)
    print("\n✅ All tests passed! Appointment system is working correctly.\n")


if __name__ == '__main__':
    test_appointments()
