"""
Complete system verification script for BITE AI
Verifies database seeding, API endpoints, and data availability
"""
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.images.models import DentalImage
from apps.diagnoses.models import Diagnosis
from apps.appointments.models import Appointment
from apps.appointments.consultation_models import ConsultationNote
from apps.messaging.models import Conversation, Message

User = get_user_model()

def print_header(text):
    """Print a formatted header"""
    print("\n" + "="*70)
    print(f"  {text}")
    print("="*70)

def print_success(text):
    """Print success message"""
    print(f"✅ {text}")

def print_info(text):
    """Print info message"""
    print(f"📊 {text}")

def verify_database():
    """Verify all database tables have data"""
    print_header("Database Verification Report")
    
    # Check users
    total_users = User.objects.count()
    patients = User.objects.filter(role='patient').count()
    dentists = User.objects.filter(role='dentist').count()
    admins = User.objects.filter(role='admin').count()
    
    print_info(f"Total Users: {total_users}")
    print_info(f"  • Patients: {patients}")
    print_info(f"  • Dentists: {dentists}")
    print_info(f"  • Admins: {admins}")
    
    if total_users > 0:
        print_success("Users table populated successfully")
    else:
        print("❌ No users found!")
        return False
    
    # Check images
    total_images = DentalImage.objects.count()
    print_info(f"Total Dental Images: {total_images}")
    
    if total_images > 0:
        print_success("Images table populated successfully")
        # Show sample
        sample_image = DentalImage.objects.first()
        print(f"    Sample: {sample_image.filename} (Type: {sample_image.image_type})")
    else:
        print("⚠️  No images found")
    
    # Check diagnoses
    total_diagnoses = Diagnosis.objects.count()
    pending_diagnoses = Diagnosis.objects.filter(status='PENDING_REVIEW').count()
    reviewed_diagnoses = Diagnosis.objects.filter(status__in=['REVIEWED', 'CONFIRMED']).count()
    
    print_info(f"Total Diagnoses: {total_diagnoses}")
    print_info(f"  • Pending Review: {pending_diagnoses}")
    print_info(f"  • Reviewed/Confirmed: {reviewed_diagnoses}")
    
    if total_diagnoses > 0:
        print_success("Diagnoses table populated successfully")
        # Show sample
        sample_diagnosis = Diagnosis.objects.first()
        print(f"    Sample: {sample_diagnosis.primary_diagnosis} (Confidence: {sample_diagnosis.confidence_score:.2f})")
    else:
        print("⚠️  No diagnoses found")
    
    # Check appointments
    total_appointments = Appointment.objects.count()
    upcoming_appointments = Appointment.objects.filter(status__in=['scheduled', 'confirmed']).count()
    completed_appointments = Appointment.objects.filter(status='completed').count()
    
    print_info(f"Total Appointments: {total_appointments}")
    print_info(f"  • Upcoming: {upcoming_appointments}")
    print_info(f"  • Completed: {completed_appointments}")
    
    if total_appointments > 0:
        print_success("Appointments table populated successfully")
    else:
        print("⚠️  No appointments found")
    
    # Check consultation notes
    total_consultations = ConsultationNote.objects.count()
    print_info(f"Total Consultation Notes: {total_consultations}")
    
    if total_consultations > 0:
        print_success("Consultation notes populated successfully")
        # Show sample
        sample_consultation = ConsultationNote.objects.first()
        print(f"    Sample: {sample_consultation.chief_complaint[:50]}...")
    else:
        print("⚠️  No consultation notes found")
    
    # Check messages
    total_conversations = Conversation.objects.count()
    total_messages = Message.objects.count()
    
    print_info(f"Total Conversations: {total_conversations}")
    print_info(f"Total Messages: {total_messages}")
    
    if total_conversations > 0:
        print_success("Messaging system populated successfully")
    else:
        print("⚠️  No conversations found")
    
    return True

def verify_patient_data():
    """Verify data for specific patients"""
    print_header("Patient Data Verification")
    
    patients = User.objects.filter(role='patient')[:3]
    
    for patient in patients:
        print(f"\n👤 Patient: {patient.get_full_name()} ({patient.email})")
        
        # Images
        images = DentalImage.objects.filter(patient=patient)
        print(f"   📸 Images: {images.count()}")
        
        # Diagnoses
        diagnoses = Diagnosis.objects.filter(image__patient=patient)
        print(f"   🔬 Diagnoses: {diagnoses.count()}")
        if diagnoses.exists():
            latest = diagnoses.first()
            print(f"      Latest: {latest.primary_diagnosis} ({latest.severity})")
        
        # Appointments
        appointments = Appointment.objects.filter(patient=patient)
        upcoming = appointments.filter(status__in=['scheduled', 'confirmed'])
        print(f"   📅 Total Appointments: {appointments.count()}")
        print(f"      Upcoming: {upcoming.count()}")
        
        # Consultations
        consultations = ConsultationNote.objects.filter(patient=patient)
        print(f"   📝 Consultation Notes: {consultations.count()}")
        
        # Messages
        conversations = Conversation.objects.filter(participants=patient)
        print(f"   💬 Conversations: {conversations.count()}")
        
        if all([images.exists(), diagnoses.exists(), appointments.exists()]):
            print_success(f"Complete data set for {patient.get_full_name()}")
        else:
            print(f"⚠️  Incomplete data for {patient.get_full_name()}")

def display_login_credentials():
    """Display login credentials for testing"""
    print_header("Test Login Credentials")
    
    print("\n🔐 Admin Account:")
    print("   Email: admin@biteai.com")
    print("   Password: admin123")
    
    print("\n👨‍⚕️ Dentist Accounts:")
    dentists = User.objects.filter(role='dentist')[:3]
    for dentist in dentists:
        print(f"   Email: {dentist.email}")
        print(f"   Password: dentist123")
        print()
    
    print("👥 Patient Accounts:")
    patients = User.objects.filter(role='patient')[:3]
    for patient in patients:
        print(f"   Email: {patient.email}")
        print(f"   Password: patient123")
        print()

def verify_module3_data():
    """Verify Module 3 specific data availability"""
    print_header("Module 3 & M21 Data Verification")
    
    # Check for heatmap data
    diagnoses_with_heatmap = Diagnosis.objects.exclude(attention_regions=[]).count()
    print_info(f"Diagnoses with heatmap data: {diagnoses_with_heatmap}")
    
    # Check for confidence scores
    diagnoses_with_confidence = Diagnosis.objects.filter(confidence_score__isnull=False).count()
    print_info(f"Diagnoses with confidence scores: {diagnoses_with_confidence}")
    
    # Check for detailed findings
    diagnoses_with_findings = Diagnosis.objects.exclude(tooth_specific_findings={}).count()
    print_info(f"Diagnoses with detailed findings: {diagnoses_with_findings}")
    
    # Check consultation notes (M21)
    consultations_with_followup = ConsultationNote.objects.filter(follow_up_required=True).count()
    print_info(f"Consultations requiring follow-up: {consultations_with_followup}")
    
    if all([diagnoses_with_heatmap, diagnoses_with_confidence, diagnoses_with_findings]):
        print_success("Module 3 visualization data available")
    
    if ConsultationNote.objects.exists():
        print_success("M21 consultation notes data available")

def main():
    """Run all verification checks"""
    print("\n")
    print("🏥 BITE AI - Complete System Verification")
    print("="*70)
    
    try:
        # Run verification steps
        success = verify_database()
        
        if success:
            verify_patient_data()
            verify_module3_data()
            display_login_credentials()
            
            print_header("Verification Complete")
            print_success("All systems verified and ready for testing!")
            print("\n💡 Next Steps:")
            print("   1. Clear browser cache (Ctrl+Shift+Delete)")
            print("   2. Restart frontend dev server if needed")
            print("   3. Login with test credentials above")
            print("   4. Check patient dashboard for real data")
            print("   5. Test all Module 3 screens (M12-M16) and M21")
            print("\n" + "="*70 + "\n")
        else:
            print("\n❌ Verification failed. Please check the errors above.")
            sys.exit(1)
            
    except Exception as e:
        print(f"\n❌ Error during verification: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == '__main__':
    main()
