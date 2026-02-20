"""
Comprehensive database seeding script for BITE AI
Creates realistic test data for all major models
"""
import os
import sys
import django
from datetime import datetime, timedelta, date, time
from decimal import Decimal
import random

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.files.base import ContentFile
from apps.accounts.models import UserProfile, UserSettings
from apps.images.models import DentalImage
from apps.diagnoses.models import Diagnosis
from apps.appointments.models import Appointment
from apps.appointments.consultation_models import ConsultationNote, TreatmentPlanItem
from apps.messaging.models import Conversation, Message

User = get_user_model()

class DatabaseSeeder:
    def __init__(self):
        self.users = {}
        self.images = []
        self.diagnoses = []
        self.appointments = []
        self.conversations = []
        
    def clear_existing_data(self):
        """Clear existing test data (optional)"""
        print("⚠️  Clearing existing data...")
        # Be careful with this in production!
        # Message.objects.all().delete()
        # Conversation.objects.all().delete()
        # ConsultationNote.objects.all().delete()
        # Appointment.objects.all().delete()
        # Diagnosis.objects.all().delete()
        # DentalImage.objects.all().delete()
        print("✓ Existing data cleared (skipped for safety)")
        
    def create_users(self):
        """Create test users for all roles"""
        print("\n📝 Creating users...")
        
        # Create admin user
        admin, created = User.objects.get_or_create(
            email='admin@biteai.com',
            defaults={
                'username': 'admin',
                'first_name': 'Admin',
                'last_name': 'User',
                'role': 'admin',
                'is_staff': True,
                'is_superuser': True,
                'is_verified': True,
            }
        )
        if created:
            admin.set_password('admin123')
            admin.save()
        self.users['admin'] = admin
        print(f"  ✓ Admin: {admin.email}")
        
        # Create dentists
        dentists_data = [
            {
                'email': 'dr.smith@biteai.com',
                'username': 'drsmith',
                'first_name': 'Sarah',
                'last_name': 'Smith',
                'specialization': 'General Dentistry',
                'license_number': 'DDS-12345',
                'years_of_experience': 15,
            },
            {
                'email': 'dr.jones@biteai.com',
                'username': 'drjones',
                'first_name': 'Michael',
                'last_name': 'Jones',
                'specialization': 'Orthodontics',
                'license_number': 'DDS-67890',
                'years_of_experience': 10,
            },
            {
                'email': 'dr.patel@biteai.com',
                'username': 'drpatel',
                'first_name': 'Priya',
                'last_name': 'Patel',
                'specialization': 'Periodontics',
                'license_number': 'DDS-54321',
                'years_of_experience': 8,
            },
        ]
        
        self.users['dentists'] = []
        for d_data in dentists_data:
            dentist, created = User.objects.get_or_create(
                email=d_data['email'],
                defaults={
                    'username': d_data['username'],
                    'first_name': d_data['first_name'],
                    'last_name': d_data['last_name'],
                    'role': 'dentist',
                    'is_verified': True,
                }
            )
            if created:
                dentist.set_password('dentist123')
                dentist.save()
                
                # Create profile
                profile, _ = UserProfile.objects.get_or_create(
                    user=dentist,
                    defaults={
                        'specialization': d_data['specialization'],
                        'license_number': d_data['license_number'],
                        'years_of_experience': d_data['years_of_experience'],
                        'clinic_name': 'BITE AI Dental Center',
                        'clinic_address': '123 Dental Street, Healthcare City',
                        'phone': f'+1-555-{random.randint(1000, 9999)}',
                    }
                )
            self.users['dentists'].append(dentist)
            print(f"  ✓ Dentist: {dentist.email} ({d_data['specialization']})")
        
        # Create patients
        patients_data = [
            {
                'email': 'john.doe@example.com',
                'username': 'johndoe',
                'first_name': 'John',
                'last_name': 'Doe',
                'date_of_birth': date(1990, 5, 15),
            },
            {
                'email': 'jane.smith@example.com',
                'username': 'janesmith',
                'first_name': 'Jane',
                'last_name': 'Smith',
                'date_of_birth': date(1985, 8, 22),
            },
            {
                'email': 'bob.wilson@example.com',
                'username': 'bobwilson',
                'first_name': 'Bob',
                'last_name': 'Wilson',
                'date_of_birth': date(1992, 3, 10),
            },
            {
                'email': 'alice.brown@example.com',
                'username': 'alicebrown',
                'first_name': 'Alice',
                'last_name': 'Brown',
                'date_of_birth': date(1988, 11, 5),
            },
        ]
        
        self.users['patients'] = []
        for p_data in patients_data:
            patient, created = User.objects.get_or_create(
                email=p_data['email'],
                defaults={
                    'username': p_data['username'],
                    'first_name': p_data['first_name'],
                    'last_name': p_data['last_name'],
                    'role': 'patient',
                    'date_of_birth': p_data['date_of_birth'],
                    'is_verified': True,
                }
            )
            if created:
                patient.set_password('patient123')
                patient.save()
                
                # Create profile
                profile, _ = UserProfile.objects.get_or_create(
                    user=patient,
                    defaults={
                        'phone': f'+1-555-{random.randint(1000, 9999)}',
                        'address': f'{random.randint(100, 999)} Main Street',
                        'city': random.choice(['New York', 'Los Angeles', 'Chicago', 'Houston']),
                        'state': random.choice(['NY', 'CA', 'IL', 'TX']),
                        'blood_type': random.choice(['A+', 'B+', 'O+', 'AB+']),
                        'allergies': random.choice(['None', 'Penicillin', 'Latex', 'Aspirin']),
                    }
                )
            self.users['patients'].append(patient)
            print(f"  ✓ Patient: {patient.email}")
    
    def create_images_and_diagnoses(self):
        """Create dental images and AI diagnoses"""
        print("\n📸 Creating dental images and diagnoses...")
        
        conditions = [
            {
                'name': 'Dental Caries',
                'severity': 'MODERATE',
                'confidence': 0.89,
                'findings': 'Multiple cavities detected on posterior teeth. Visible decay on teeth #18 and #19.',
                'recommendations': 'Schedule filling appointment. Improve oral hygiene routine. Consider fluoride treatment.',
            },
            {
                'name': 'Gingivitis',
                'severity': 'MILD',
                'confidence': 0.92,
                'findings': 'Mild inflammation of gums with early signs of plaque buildup.',
                'recommendations': 'Professional cleaning recommended. Daily flossing essential. Use antimicrobial mouthwash.',
            },
            {
                'name': 'Periodontitis',
                'severity': 'SEVERE',
                'confidence': 0.85,
                'findings': 'Advanced gum disease with bone loss visible on radiograph. Deep periodontal pockets detected.',
                'recommendations': 'Urgent periodontal treatment required. Deep cleaning (scaling and root planing). Possible surgical intervention.',
            },
            {
                'name': 'Tooth Abscess',
                'severity': 'SEVERE',
                'confidence': 0.94,
                'findings': 'Periapical abscess detected on tooth #14. Visible swelling and radiolucency.',
                'recommendations': 'Immediate treatment required. Root canal therapy or extraction. Antibiotics prescribed.',
            },
            {
                'name': 'Healthy',
                'severity': 'NORMAL',
                'confidence': 0.96,
                'findings': 'No significant pathology detected. Teeth and gums appear healthy.',
                'recommendations': 'Maintain current oral hygiene routine. Schedule regular checkups every 6 months.',
            },
        ]
        
        image_types = ['xray', 'intraoral', 'panoramic']
        
        for patient in self.users['patients']:
            # Create 2-4 images per patient
            num_images = random.randint(2, 4)
            for i in range(num_images):
                condition = random.choice(conditions)
                
                # Create image
                image = DentalImage.objects.create(
                    uploader=patient,
                    patient=patient,
                    filename=f'dental_{patient.username}_{i+1}.jpg',
                    file=f'dental_images/2024/12/sample_{i}.jpg',  # Placeholder path
                    file_size=random.randint(100000, 500000),
                    image_type=random.choice(image_types),
                    tooth_region=f'Tooth #{random.randint(1, 32)}',
                    status='processed',
                    quality_score=random.uniform(0.7, 1.0),
                    width=1024,
                    height=768,
                    metadata={
                        'device': 'Digital X-Ray Scanner',
                        'captured_date': str(timezone.now().date()),
                    }
                )
                self.images.append(image)
                
                # Create diagnosis
                diagnosis = Diagnosis.objects.create(
                    image=image,
                    model_version='v2.1.0',
                    model_name='Swin-UNet',
                    primary_diagnosis=condition['name'],
                    secondary_diagnoses=[
                        'Tooth discoloration',
                        'Minor plaque buildup',
                    ] if condition['severity'] != 'NORMAL' else [],
                    confidence_score=condition['confidence'],
                    severity=condition['severity'],
                    detected_conditions={
                        condition['name']: {
                            'confidence': condition['confidence'],
                            'severity': condition['severity'],
                            'affected_areas': [f'Tooth #{random.randint(1, 32)}'],
                        }
                    },
                    tooth_specific_findings={
                        f'tooth_{random.randint(1, 32)}': {
                            'condition': condition['name'],
                            'confidence': condition['confidence'],
                            'notes': 'Detailed findings for specific tooth',
                        }
                    },
                    attention_regions=[
                        {'x': random.randint(100, 900), 'y': random.randint(100, 600), 'importance': random.uniform(0.6, 1.0)}
                        for _ in range(3)
                    ],
                    findings=condition['findings'],
                    recommendations=condition['recommendations'],
                    differential_diagnosis='Consider alternative diagnoses based on clinical examination.',
                    status=random.choice(['PENDING_REVIEW', 'REVIEWED', 'CONFIRMED']),
                    reviewed_by=random.choice(self.users['dentists']) if random.random() > 0.3 else None,
                )
                self.diagnoses.append(diagnosis)
                
        print(f"  ✓ Created {len(self.images)} images and {len(self.diagnoses)} diagnoses")
    
    def create_appointments(self):
        """Create appointments with consultation notes"""
        print("\n📅 Creating appointments and consultation notes...")
        
        appointment_types = [
            ('checkup', 'General Checkup'),
            ('cleaning', 'Dental Cleaning'),
            ('consultation', 'Consultation'),
            ('follow_up', 'Follow-up'),
        ]
        
        reasons = [
            'Routine dental checkup and cleaning',
            'Follow-up on previous treatment',
            'Tooth pain and sensitivity',
            'AI diagnosis review and treatment planning',
            'Cavity filling consultation',
        ]
        
        # Create appointments for each patient
        for patient in self.users['patients']:
            dentist = random.choice(self.users['dentists'])
            
            # Past appointments (completed with consultation notes)
            for i in range(2, 4):
                appointment_date = date.today() - timedelta(days=random.randint(30, 180))
                appointment_time = time(hour=random.randint(9, 16), minute=random.choice([0, 30]))
                
                appointment = Appointment.objects.create(
                    patient=patient,
                    dentist=dentist,
                    appointment_date=appointment_date,
                    appointment_time=appointment_time,
                    duration_minutes=random.choice([30, 45, 60]),
                    appointment_type=random.choice(appointment_types)[0],
                    status='completed',
                    reason=random.choice(reasons),
                    notes=f'Appointment completed successfully. Patient responded well to treatment.',
                    created_by=patient,
                )
                self.appointments.append(appointment)
                
                # Create consultation note
                consultation = ConsultationNote.objects.create(
                    appointment=appointment,
                    dentist=dentist,
                    patient=patient,
                    chief_complaint=random.choice(reasons),
                    clinical_findings='Oral examination reveals generally good dental health. Some areas of concern noted.',
                    oral_hygiene_status=random.choice(['excellent', 'good', 'fair']),
                    blood_pressure='120/80',
                    pulse_rate=72,
                    diagnosis=random.choice([
                        'Dental Caries - Moderate',
                        'Gingivitis - Mild',
                        'Healthy - Routine Checkup',
                        'Tooth Sensitivity',
                    ]),
                    severity_assessment=random.choice(['mild', 'moderate']),
                    treatment_plan='Standard treatment protocol applied. Monitor progress and schedule follow-up.',
                    procedures_performed='Dental examination, X-rays, Professional cleaning',
                    medications_prescribed=[
                        {'name': 'Fluoride Gel', 'dosage': 'Topical application', 'duration': '1 session'},
                    ] if random.random() > 0.5 else [],
                    follow_up_required=random.choice([True, False]),
                    follow_up_date=date.today() + timedelta(days=random.randint(30, 90)) if random.random() > 0.5 else None,
                    follow_up_instructions='Continue good oral hygiene. Return if symptoms persist.',
                    home_care_instructions='Brush twice daily, floss regularly, use prescribed mouthwash.',
                    urgency_level=random.choice(['routine', 'priority']),
                    estimated_cost=Decimal(str(random.randint(100, 500))),
                    shared_with_patient=True,
                )
                
                # Add treatment plan items
                TreatmentPlanItem.objects.create(
                    consultation_note=consultation,
                    procedure_name='Dental Cleaning',
                    description='Professional teeth cleaning and polishing',
                    priority=random.choice(['routine', 'recommended']),
                    estimated_cost=Decimal('150.00'),
                    estimated_duration_minutes=45,
                    status='completed',
                )
            
            # Upcoming appointments
            for i in range(1, 2):
                appointment_date = date.today() + timedelta(days=random.randint(7, 60))
                appointment_time = time(hour=random.randint(9, 16), minute=random.choice([0, 30]))
                
                appointment = Appointment.objects.create(
                    patient=patient,
                    dentist=dentist,
                    appointment_date=appointment_date,
                    appointment_time=appointment_time,
                    duration_minutes=30,
                    appointment_type=random.choice(appointment_types)[0],
                    status=random.choice(['scheduled', 'confirmed']),
                    reason=random.choice(reasons),
                    created_by=patient,
                )
                self.appointments.append(appointment)
        
        print(f"  ✓ Created {len(self.appointments)} appointments with consultation notes")
    
    def create_messages(self):
        """Create messaging conversations"""
        print("\n💬 Creating messages and conversations...")
        
        conversation_subjects = [
            'Question about recent diagnosis',
            'Follow-up appointment scheduling',
            'Treatment plan discussion',
            'Post-procedure care instructions',
            'General dental health inquiry',
        ]
        
        message_templates = [
            'Hello, I have a question about my recent diagnosis.',
            'Thank you for the detailed explanation. When should I schedule my next visit?',
            'I\'m experiencing some discomfort. Should I be concerned?',
            'The treatment went well. What are the next steps?',
            'I would like to discuss the AI analysis results with you.',
        ]
        
        for patient in self.users['patients']:
            dentist = random.choice(self.users['dentists'])
            
            # Create 1-2 conversations per patient
            for i in range(random.randint(1, 2)):
                conversation = Conversation.objects.create(
                    subject=random.choice(conversation_subjects),
                    conversation_type=random.choice(['consultation', 'follow_up', 'general']),
                    last_message_at=timezone.now() - timedelta(hours=random.randint(1, 72)),
                )
                conversation.participants.add(patient, dentist)
                
                # Add related appointment if exists
                if self.appointments:
                    conversation.appointment = random.choice([a for a in self.appointments if a.patient == patient])
                    conversation.save()
                
                self.conversations.append(conversation)
                
                # Create 3-6 messages per conversation
                for j in range(random.randint(3, 6)):
                    sender = patient if j % 2 == 0 else dentist
                    
                    Message.objects.create(
                        conversation=conversation,
                        sender=sender,
                        content=random.choice(message_templates) if sender == patient else 
                                'Thank you for reaching out. Let me address your concerns...',
                        is_read=random.choice([True, False]),
                        read_at=timezone.now() if random.random() > 0.3 else None,
                        created_at=timezone.now() - timedelta(hours=random.randint(1, 72) - j),
                    )
        
        print(f"  ✓ Created {len(self.conversations)} conversations with messages")
    
    def run(self):
        """Run the complete seeding process"""
        print("\n" + "="*60)
        print("🌱 BITE AI Database Seeder")
        print("="*60)
        
        try:
            # Uncomment to clear existing data
            # self.clear_existing_data()
            
            self.create_users()
            self.create_images_and_diagnoses()
            self.create_appointments()
            self.create_messages()
            
            print("\n" + "="*60)
            print("✅ Database seeding completed successfully!")
            print("="*60)
            print("\n📊 Summary:")
            print(f"  • Users: {len(self.users.get('patients', [])) + len(self.users.get('dentists', [])) + 1}")
            print(f"  • Patients: {len(self.users.get('patients', []))}")
            print(f"  • Dentists: {len(self.users.get('dentists', []))}")
            print(f"  • Images: {len(self.images)}")
            print(f"  • Diagnoses: {len(self.diagnoses)}")
            print(f"  • Appointments: {len(self.appointments)}")
            print(f"  • Conversations: {len(self.conversations)}")
            
            print("\n🔐 Login Credentials:")
            print("  Admin:   admin@biteai.com / admin123")
            print("  Dentist: dr.smith@biteai.com / dentist123")
            print("  Patient: john.doe@example.com / patient123")
            print("="*60 + "\n")
            
        except Exception as e:
            print(f"\n❌ Error during seeding: {str(e)}")
            import traceback
            traceback.print_exc()
            sys.exit(1)


if __name__ == '__main__':
    seeder = DatabaseSeeder()
    seeder.run()
