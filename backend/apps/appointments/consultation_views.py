"""
ViewSet for consultation notes management.
"""
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend

from .consultation_models import ConsultationNote, TreatmentPlanItem
from .consultation_serializers import (
    ConsultationNoteSerializer,
    ConsultationNoteDetailSerializer,
    ConsultationNoteCreateSerializer,
    TreatmentPlanItemSerializer
)
from apps.appointments.models import Appointment


class ConsultationNoteViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing consultation notes.
    
    Patients can:
    - View their own consultation notes (if shared)
    
    Dentists can:
    - Create consultation notes for their appointments
    - View and edit their notes
    - Mark notes as private or shared
    
    Admins can:
    - View all notes
    - Full CRUD operations
    """
    
    queryset = ConsultationNote.objects.select_related(
        'appointment', 'dentist', 'patient'
    ).prefetch_related('treatment_items')
    
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['urgency_level', 'follow_up_required', 'shared_with_patient']
    search_fields = ['chief_complaint', 'diagnosis', 'treatment_plan']
    ordering_fields = ['created_at', 'follow_up_date']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create' or self.action == 'update':
            return ConsultationNoteCreateSerializer
        elif self.action == 'retrieve':
            return ConsultationNoteDetailSerializer
        return ConsultationNoteSerializer
    
    def get_queryset(self):
        """Filter notes based on user role."""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role == 'patient':
            # Patients can only see their own shared notes
            queryset = queryset.filter(
                patient=user,
                shared_with_patient=True
            )
        elif user.role == 'dentist':
            # Dentists can see their own notes
            queryset = queryset.filter(dentist=user)
        # Admins can see all notes
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by appointment
        appointment_id = self.request.query_params.get('appointment')
        if appointment_id:
            queryset = queryset.filter(appointment_id=appointment_id)
        
        return queryset
    
    def perform_create(self, serializer):
        """Automatically set dentist from authenticated user."""
        serializer.save()
    
    @action(detail=True, methods=['post'])
    def toggle_share(self, request, pk=None):
        """Toggle whether note is shared with patient."""
        note = self.get_object()
        
        # Only dentist who created the note can toggle sharing
        if request.user.role == 'dentist' and note.dentist != request.user:
            return Response(
                {'error': 'You can only modify your own notes.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        note.shared_with_patient = not note.shared_with_patient
        note.save()
        
        return Response({
            'shared_with_patient': note.shared_with_patient,
            'message': f"Note is now {'shared with' if note.shared_with_patient else 'hidden from'} patient."
        })
    
    @action(detail=True, methods=['post'])
    def add_treatment_item(self, request, pk=None):
        """Add a treatment plan item to the consultation note."""
        note = self.get_object()
        
        # Check permissions
        if request.user.role == 'dentist' and note.dentist != request.user:
            return Response(
                {'error': 'You can only modify your own notes.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = TreatmentPlanItemSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(consultation_note=note)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def treatment_items(self, request, pk=None):
        """Get all treatment items for a consultation note."""
        note = self.get_object()
        items = note.treatment_items.all()
        serializer = TreatmentPlanItemSerializer(items, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def by_patient(self, request):
        """Get all consultation notes for a specific patient."""
        patient_id = request.query_params.get('patient_id')
        
        if not patient_id:
            return Response(
                {'error': 'patient_id parameter is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check permissions
        if request.user.role == 'patient' and str(request.user.id) != patient_id:
            return Response(
                {'error': 'You can only view your own notes.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        notes = self.get_queryset().filter(patient_id=patient_id)
        serializer = self.get_serializer(notes, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recent consultation notes (last 30 days)."""
        from datetime import timedelta
        from django.utils import timezone
        
        thirty_days_ago = timezone.now() - timedelta(days=30)
        notes = self.get_queryset().filter(created_at__gte=thirty_days_ago)
        serializer = self.get_serializer(notes, many=True)
        return Response(serializer.data)


class TreatmentPlanItemViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing individual treatment plan items.
    """
    
    queryset = TreatmentPlanItem.objects.select_related('consultation_note')
    serializer_class = TreatmentPlanItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'scheduled_date']
    ordering_fields = ['priority', 'scheduled_date', 'created_at']
    ordering = ['priority']
    
    def get_queryset(self):
        """Filter items based on user role."""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role == 'patient':
            # Patients can only see items from shared notes
            queryset = queryset.filter(
                consultation_note__patient=user,
                consultation_note__shared_with_patient=True
            )
        elif user.role == 'dentist':
            # Dentists can see items from their notes
            queryset = queryset.filter(consultation_note__dentist=user)
        # Admins can see all items
        
        return queryset
    
    @action(detail=True, methods=['post'])
    def mark_completed(self, request, pk=None):
        """Mark a treatment item as completed."""
        from django.utils import timezone
        
        item = self.get_object()
        
        # Check permissions
        if request.user.role == 'dentist' and item.consultation_note.dentist != request.user:
            return Response(
                {'error': 'You can only modify your own treatment items.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        item.status = 'completed'
        item.completion_date = timezone.now().date()
        item.completion_notes = request.data.get('completion_notes', '')
        item.save()
        
        serializer = self.get_serializer(item)
        return Response(serializer.data)
