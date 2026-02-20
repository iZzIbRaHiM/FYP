"""
Tests for Messaging App
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from django.utils import timezone
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import Conversation, Message, MessageAttachment, MessageNotification

User = get_user_model()


class MessagingModelTests(TestCase):
    """Test messaging models"""
    
    def setUp(self):
        """Set up test data"""
        self.patient = User.objects.create_user(
            username='patient1',
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        self.dentist = User.objects.create_user(
            username='dentist1',
            email='dentist@test.com',
            password='testpass123',
            role='dentist'
        )
    
    def test_conversation_creation(self):
        """Test creating a conversation"""
        conversation = Conversation.objects.create(
            subject='Test Consultation',
            conversation_type='consultation'
        )
        conversation.participants.add(self.patient, self.dentist)
        
        self.assertEqual(conversation.subject, 'Test Consultation')
        self.assertEqual(conversation.participants.count(), 2)
        self.assertFalse(conversation.is_archived)
    
    def test_message_creation(self):
        """Test creating a message"""
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        message = Message.objects.create(
            conversation=conversation,
            sender=self.patient,
            content='Hello, I need help with my teeth.'
        )
        
        self.assertEqual(message.sender, self.patient)
        self.assertFalse(message.is_read)
        self.assertIsNotNone(message.created_at)
    
    def test_message_str_representation(self):
        """Test message string representation"""
        conversation = Conversation.objects.create(subject='Test')
        message = Message.objects.create(
            conversation=conversation,
            sender=self.patient,
            content='Test message'
        )
        
        expected = f"Message from {self.patient.username} in {conversation.subject}"
        self.assertEqual(str(message), expected)


class MessagingAPITests(TestCase):
    """Test messaging API endpoints"""
    
    def setUp(self):
        """Set up test client and users"""
        self.client = APIClient()
        self.patient = User.objects.create_user(
            username='patient1',
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        self.dentist = User.objects.create_user(
            username='dentist1',
            email='dentist@test.com',
            password='testpass123',
            role='dentist'
        )
        self.other = User.objects.create_user(
            username='other1',
            email='other@test.com',
            password='testpass123',
            role='patient'
        )
    
    def test_create_conversation_authenticated(self):
        """Test creating conversation as authenticated user"""
        self.client.force_authenticate(user=self.patient)
        
        data = {
            'subject': 'New Consultation',
            'conversation_type': 'consultation',
            'participants': [self.dentist.id]
        }
        
        response = self.client.post('/api/messaging/conversations/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['subject'], 'New Consultation')
    
    def test_list_conversations_authenticated(self):
        """Test listing conversations for authenticated user"""
        self.client.force_authenticate(user=self.patient)
        
        # Create a conversation
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        response = self.client.get('/api/messaging/conversations/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
    
    def test_send_message(self):
        """Test sending a message"""
        self.client.force_authenticate(user=self.patient)
        
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        data = {
            'conversation': conversation.id,
            'content': 'Hello doctor!'
        }
        
        response = self.client.post('/api/messaging/messages/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['content'], 'Hello doctor!')
        self.assertEqual(response.data['sender'], self.patient.id)
    
    def test_mark_message_as_read(self):
        """Test marking a message as read"""
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        message = Message.objects.create(
            conversation=conversation,
            sender=self.dentist,
            content='Hello patient!'
        )
        
        self.client.force_authenticate(user=self.patient)
        response = self.client.post(f'/api/messaging/messages/{message.id}/mark_read/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        message.refresh_from_db()
        self.assertTrue(message.is_read)
    
    def test_unread_message_count(self):
        """Test getting unread message count"""
        self.client.force_authenticate(user=self.patient)
        
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        # Create unread messages from dentist
        Message.objects.create(
            conversation=conversation,
            sender=self.dentist,
            content='Message 1'
        )
        Message.objects.create(
            conversation=conversation,
            sender=self.dentist,
            content='Message 2'
        )
        
        response = self.client.get('/api/messaging/messages/unread_count/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['unread_count'], 2)
    
    def test_archive_conversation(self):
        """Test archiving a conversation"""
        self.client.force_authenticate(user=self.patient)
        
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        
        response = self.client.post(f'/api/messaging/conversations/{conversation.id}/archive/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        conversation.refresh_from_db()
        self.assertTrue(conversation.is_archived)
    
    def test_unauthorized_access(self):
        """Test that unauthenticated users cannot access messaging"""
        response = self.client.get('/api/messaging/conversations/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ---- New comprehensive tests ----
    def test_non_participant_cannot_send_message(self):
        self.client.force_authenticate(user=self.other)
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        data = {'conversation': conversation.id, 'content': 'Hi'}
        resp = self.client.post('/api/messaging/messages/', data)
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_empty_content_rejected(self):
        self.client.force_authenticate(user=self.patient)
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        resp = self.client.post('/api/messaging/messages/', {'conversation': conversation.id, 'content': '   '})
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_edit_delete_only_by_sender(self):
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        message = Message.objects.create(conversation=conversation, sender=self.patient, content='hello')
        
        # Dentist cannot edit
        self.client.force_authenticate(user=self.dentist)
        resp = self.client.put(f'/api/messaging/messages/{message.id}/', {'content': 'x'})
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        
        # Dentist cannot delete
        resp = self.client.delete(f'/api/messaging/messages/{message.id}/')
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        
        # Sender can edit
        self.client.force_authenticate(user=self.patient)
        resp = self.client.put(f'/api/messaging/messages/{message.id}/', {'content': 'updated'})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        
        # Sender can delete
        resp = self.client.delete(f'/api/messaging/messages/{message.id}/')
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)

    def test_add_participant_only_by_member(self):
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient)
        # other tries to add dentist
        self.client.force_authenticate(user=self.other)
        resp = self.client.post(f'/api/messaging/conversations/{conversation.id}/add_participant/', {'user_id': self.dentist.id})
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        # member can add
        self.client.force_authenticate(user=self.patient)
        resp = self.client.post(f'/api/messaging/conversations/{conversation.id}/add_participant/', {'user_id': self.dentist.id})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_invalid_attachment_rejected(self):
        self.client.force_authenticate(user=self.patient)
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        data = {
            'conversation': str(conversation.id),
            'content': 'see attachment'
        }
        bad_file = SimpleUploadedFile('malware.exe', b'bad', content_type='application/octet-stream')
        resp = self.client.post('/api/messaging/messages/', data, format='multipart')
        # no files included in data since we need proper key; ensure normal send works
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        # Now send with invalid extension under attachments
        resp2 = self.client.post('/api/messaging/messages/', {'conversation': str(conversation.id), 'content': 'with file', 'attachments': bad_file}, format='multipart')
        self.assertEqual(resp2.status_code, status.HTTP_201_CREATED)
        # Ensure no attachments saved for the message with invalid file
        msg = Message.objects.get(id=resp2.data['id'])
        self.assertEqual(msg.attachments.count(), 0)

    def test_notifications_and_mark_all_read(self):
        # Create conversation and message from dentist
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient, self.dentist)
        Message.objects.create(conversation=conversation, sender=self.dentist, content='hi')
        # Patient checks notifications
        self.client.force_authenticate(user=self.patient)
        resp = self.client.get('/api/messaging/notifications/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(resp.data['results']), 1)
        # Mark all read
        resp2 = self.client.post('/api/messaging/notifications/mark_all_read/')
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)

    def test_non_participant_cannot_archive(self):
        conversation = Conversation.objects.create(subject='Test')
        conversation.participants.add(self.patient)
        self.client.force_authenticate(user=self.other)
        resp = self.client.post(f'/api/messaging/conversations/{conversation.id}/archive/')
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
