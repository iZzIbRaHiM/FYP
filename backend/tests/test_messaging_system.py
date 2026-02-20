"""
Test script to verify messaging endpoints are working correctly.
Run this script to check if conversations can be created.
"""
import os
import sys
import django

# Set up Django environment
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.messaging.models import Conversation, Message
from apps.messaging.serializers import ConversationSerializer, MessageSerializer

User = get_user_model()


def test_messaging_system():
    """Test the messaging system"""
    print("=" * 60)
    print("TESTING MESSAGING SYSTEM")
    print("=" * 60)
    
    # Get users
    patients = User.objects.filter(role='PATIENT')
    dentists = User.objects.filter(role='DENTIST')
    
    print(f"\n📊 User Statistics:")
    print(f"   - Patients: {patients.count()}")
    print(f"   - Dentists: {dentists.count()}")
    
    if not patients.exists():
        print("\n❌ No patients found!")
        return
    
    if not dentists.exists():
        print("\n❌ No dentists found!")
        return
    
    patient = patients.first()
    dentist = dentists.first()
    
    print(f"\n👤 Test Users:")
    print(f"   - Patient: {patient.get_full_name()} ({patient.email})")
    print(f"   - Dentist: {dentist.get_full_name()} ({dentist.email})")
    
    # Test conversation creation
    print(f"\n🔧 Creating test conversation...")
    try:
        conversation = Conversation.objects.create(
            subject="Test Consultation",
            conversation_type="consultation"
        )
        conversation.participants.add(patient, dentist)
        print(f"   ✅ Conversation created: {conversation.id}")
        
        # Serialize and check
        serializer = ConversationSerializer(conversation)
        print(f"   📝 Serialized data keys: {list(serializer.data.keys())}")
        print(f"   📝 Participants: {serializer.data.get('participants_details', [])}")
        
        # Test message creation
        print(f"\n💬 Creating test message...")
        message = Message.objects.create(
            conversation=conversation,
            sender=patient,
            content="Hello, I have a question about my recent diagnosis."
        )
        print(f"   ✅ Message created: {message.id}")
        
        msg_serializer = MessageSerializer(message)
        print(f"   📝 Message data keys: {list(msg_serializer.data.keys())}")
        
        # Test queryset
        print(f"\n🔍 Testing queryset filtering...")
        patient_conversations = Conversation.objects.filter(participants=patient)
        print(f"   - Patient conversations: {patient_conversations.count()}")
        
        dentist_conversations = Conversation.objects.filter(participants=dentist)
        print(f"   - Dentist conversations: {dentist_conversations.count()}")
        
        # Clean up
        print(f"\n🧹 Cleaning up test data...")
        conversation.delete()
        print(f"   ✅ Test conversation deleted")
        
        print(f"\n✅ ALL TESTS PASSED!")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        import traceback
        traceback.print_exc()


if __name__ == '__main__':
    test_messaging_system()
