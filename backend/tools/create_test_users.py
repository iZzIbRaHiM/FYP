#!/usr/bin/env python
"""Create minimal test users for testing"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from apps.accounts.models import User, UserProfile

def create_test_users():
    print("\n=== Creating Test Users ===\n")
    
    # Admin
    admin, created = User.objects.get_or_create(
        email='a1@gmail.com',
        defaults={
            'username': 'admin1',
            'first_name': 'Admin',
            'last_name': 'One',
            'role': 'admin',
            'is_staff': True,
            'is_superuser': True,
            'is_verified': True,
        }
    )
    if created:
        admin.set_password('testpass123')
        admin.save()
        print(f"✅ Created Admin: {admin.email}")
    else:
        admin.set_password('testpass123')
        admin.save()
        print(f"✅ Updated Admin: {admin.email}")
    
    # Dentist 1
    dentist1, created = User.objects.get_or_create(
        email='d1@gmail.com',
        defaults={
            'username': 'dentist1',
            'first_name': 'Dentist',
            'last_name': 'One',
            'role': 'dentist',
            'is_verified': True,
        }
    )
    if created:
        dentist1.set_password('testpass123')
        dentist1.save()
        UserProfile.objects.get_or_create(
            user=dentist1,
            defaults={
                'specialization': 'General Dentistry',
                'license_number': 'DDS-001',
                'years_of_experience': 5,
            }
        )
        print(f"✅ Created Dentist: {dentist1.email}")
    else:
        dentist1.set_password('testpass123')
        dentist1.save()
        print(f"✅ Updated Dentist: {dentist1.email}")
    
    # Dentist 2
    dentist2, created = User.objects.get_or_create(
        email='d2@gmail.com',
        defaults={
            'username': 'dentist2',
            'first_name': 'Dentist',
            'last_name': 'Two',
            'role': 'dentist',
            'is_verified': True,
        }
    )
    if created:
        dentist2.set_password('testpass123')
        dentist2.save()
        UserProfile.objects.get_or_create(
            user=dentist2,
            defaults={
                'specialization': 'Orthodontics',
                'license_number': 'DDS-002',
                'years_of_experience': 10,
            }
        )
        print(f"✅ Created Dentist: {dentist2.email}")
    else:
        dentist2.set_password('testpass123')
        dentist2.save()
        print(f"✅ Updated Dentist: {dentist2.email}")
    
    # Patient 1
    patient1, created = User.objects.get_or_create(
        email='p1@gmail.com',
        defaults={
            'username': 'patient1',
            'first_name': 'Patient',
            'last_name': 'One',
            'role': 'patient',
            'is_verified': True,
        }
    )
    if created:
        patient1.set_password('testpass123')
        patient1.save()
        UserProfile.objects.get_or_create(
            user=patient1,
            defaults={
                'phone': '+1-555-0001',
                'assigned_dentist': dentist1,
            }
        )
        print(f"✅ Created Patient: {patient1.email} (Assigned to {dentist1.email})")
    else:
        patient1.set_password('testpass123')
        patient1.save()
        profile, _ = UserProfile.objects.get_or_create(user=patient1)
        profile.assigned_dentist = dentist1
        profile.save()
        print(f"✅ Updated Patient: {patient1.email} (Assigned to {dentist1.email})")
    
    # Patient 2
    patient2, created = User.objects.get_or_create(
        email='p2@gmail.com',
        defaults={
            'username': 'patient2',
            'first_name': 'Patient',
            'last_name': 'Two',
            'role': 'patient',
            'is_verified': True,
        }
    )
    if created:
        patient2.set_password('testpass123')
        patient2.save()
        UserProfile.objects.get_or_create(
            user=patient2,
            defaults={
                'phone': '+1-555-0002',
                'assigned_dentist': dentist2,
            }
        )
        print(f"✅ Created Patient: {patient2.email} (Assigned to {dentist2.email})")
    else:
        patient2.set_password('testpass123')
        patient2.save()
        profile, _ = UserProfile.objects.get_or_create(user=patient2)
        profile.assigned_dentist = dentist2
        profile.save()
        print(f"✅ Updated Patient: {patient2.email} (Assigned to {dentist2.email})")
    
    print("\n=== Test Users Ready ===")
    print("\nLogin Credentials (all use password: testpass123):")
    print(f"  Admin:    {admin.email}")
    print(f"  Dentist1: {dentist1.email}")
    print(f"  Dentist2: {dentist2.email}")
    print(f"  Patient1: {patient1.email} (assigned to d1@gmail.com)")
    print(f"  Patient2: {patient2.email} (assigned to d2@gmail.com)")
    print("\nFrontend: http://localhost:3000")
    print("Backend:  http://localhost:8000")

if __name__ == '__main__':
    create_test_users()
