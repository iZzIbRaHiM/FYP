"""
Medical History API Views
"""
from rest_framework import viewsets, status, filters, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import (
    MedicalHistory,
    MedicalCondition,
    Medication,
    Allergy,
    Surgery
)
from .serializers import (
    MedicalHistorySerializer,
    MedicalHistoryCreateUpdateSerializer,
    MedicalHistorySummarySerializer,
    MedicalConditionSerializer,
    MedicationSerializer,
    AllergySerializer,
    SurgerySerializer
)


class MedicalHistoryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing patient medical history.
    
    Endpoints:
    - GET /medical-history/ - List medical histories
    - POST /medical-history/ - Create medical history
    - GET /medical-history/{id}/ - Get medical history details
    - PUT /medical-history/{id}/ - Update medical history
    - PATCH /medical-history/{id}/ - Partial update
    - DELETE /medical-history/{id}/ - Delete medical history
    - GET /medical-history/my-history/ - Get current user's history
    - POST /medical-history/{id}/mark_reviewed/ - Mark as reviewed
    """
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['patient__username', 'patient__email', 'patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at', 'updated_at', 'last_reviewed']
    ordering = ['-updated_at']
    
    def get_queryset(self):
        """
        Return medical histories based on user type.
        Patients see only their own, dentists see all.
        """
        user = self.request.user
        
        if user.role == 'patient':
            return MedicalHistory.objects.filter(patient=user).prefetch_related(
                'conditions', 'medications', 'allergies', 'surgeries'
            )
        elif user.role == 'dentist':
            queryset = MedicalHistory.objects.all().select_related(
                'patient', 'reviewed_by'
            ).prefetch_related(
                'conditions', 'medications', 'allergies', 'surgeries'
            )
            
            # Filter by completion status
            completed = self.request.query_params.get('completed', None)
            if completed is not None:
                queryset = queryset.filter(completed=(completed.lower() == 'true'))
            
            # Filter by reviewed status
            reviewed = self.request.query_params.get('reviewed', None)
            if reviewed is not None:
                if reviewed.lower() == 'true':
                    queryset = queryset.filter(last_reviewed__isnull=False)
                else:
                    queryset = queryset.filter(last_reviewed__isnull=True)
            
            return queryset
        
        return MedicalHistory.objects.none()
    
    def get_serializer_class(self):
        """Use different serializers for different actions"""
        if self.action == 'list':
            return MedicalHistorySummarySerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return MedicalHistoryCreateUpdateSerializer
        return MedicalHistorySerializer
    
    def perform_create(self, serializer):
        """Set patient to current user if not specified"""
        if self.request.user.role == 'patient':
            serializer.save(patient=self.request.user)
        else:
            serializer.save()
    
    @action(detail=False, methods=['get'], url_path='my-history')
    def my_history(self, request):
        """Get the medical history of the current user"""
        if request.user.role != 'patient':
            return Response(
                {'error': 'Only patients can access this endpoint'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            medical_history = MedicalHistory.objects.get(patient=request.user)
            serializer = MedicalHistorySerializer(medical_history)
            return Response(serializer.data)
        except MedicalHistory.DoesNotExist:
            return Response(
                {'error': 'Medical history not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['post'])
    def mark_reviewed(self, request, pk=None):
        """Mark medical history as reviewed by dentist"""
        if request.user.role != 'dentist':
            return Response(
                {'error': 'Only dentists can review medical histories'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        medical_history = self.get_object()
        medical_history.mark_reviewed(request.user)
        
        return Response({
            'status': 'medical history marked as reviewed',
            'reviewed_at': medical_history.last_reviewed,
            'reviewed_by': request.user.get_full_name()
        })


class MedicalConditionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing medical conditions.
    
    Conditions are linked to a medical history record.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MedicalConditionSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name']
    ordering = ['-is_current', '-diagnosed_date']
    
    def get_queryset(self):
        """Return conditions for user's medical history"""
        user = self.request.user
        
        if user.role == 'patient':
            try:
                medical_history = user.medical_history
                return MedicalCondition.objects.filter(medical_history=medical_history)
            except MedicalHistory.DoesNotExist:
                return MedicalCondition.objects.none()
        elif user.role == 'dentist':
            # Filter by medical history if specified
            history_id = self.request.query_params.get('medical_history', None)
            if history_id:
                return MedicalCondition.objects.filter(medical_history_id=history_id)
            return MedicalCondition.objects.all()
        
        return MedicalCondition.objects.none()
    
    def perform_create(self, serializer):
        """Attach to current patient's medical history when creating"""
        user = self.request.user
        if user.role == 'patient':
            try:
                serializer.save(medical_history=user.medical_history)
            except MedicalHistory.DoesNotExist:
                raise serializers.ValidationError({'medical_history': 'Create medical history first.'})
        else:
            # Expect medical_history in request data for dentists/admins
            mh_id = self.request.data.get('medical_history')
            if not mh_id:
                raise serializers.ValidationError({'medical_history': 'This field is required.'})
            serializer.save(medical_history=get_object_or_404(MedicalHistory, pk=mh_id))


class MedicationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing medications.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MedicationSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'purpose']
    ordering = ['-is_current', 'name']
    
    def get_queryset(self):
        """Return medications for user's medical history"""
        user = self.request.user
        
        if user.role == 'patient':
            try:
                medical_history = user.medical_history
                queryset = Medication.objects.filter(medical_history=medical_history)
            except MedicalHistory.DoesNotExist:
                return Medication.objects.none()
        elif user.role == 'dentist':
            history_id = self.request.query_params.get('medical_history', None)
            if history_id:
                queryset = Medication.objects.filter(medical_history_id=history_id)
            else:
                queryset = Medication.objects.all()
        else:
            return Medication.objects.none()
        
        # Filter by current status
        is_current = self.request.query_params.get('is_current', None)
        if is_current is not None:
            queryset = queryset.filter(is_current=(is_current.lower() == 'true'))
        
        return queryset
    
    def perform_create(self, serializer):
        user = self.request.user
        if user.role == 'patient':
            try:
                serializer.save(medical_history=user.medical_history)
            except MedicalHistory.DoesNotExist:
                raise serializers.ValidationError({'medical_history': 'Create medical history first.'})
        else:
            mh_id = self.request.data.get('medical_history')
            if not mh_id:
                raise serializers.ValidationError({'medical_history': 'This field is required.'})
            serializer.save(medical_history=get_object_or_404(MedicalHistory, pk=mh_id))


class AllergyViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing allergies.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AllergySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['allergen', 'reaction']
    ordering = ['-severity', 'allergen']
    
    def get_queryset(self):
        """Return allergies for user's medical history"""
        user = self.request.user
        
        if user.role == 'patient':
            try:
                medical_history = user.medical_history
                queryset = Allergy.objects.filter(medical_history=medical_history)
            except MedicalHistory.DoesNotExist:
                return Allergy.objects.none()
        elif user.role == 'dentist':
            history_id = self.request.query_params.get('medical_history', None)
            if history_id:
                queryset = Allergy.objects.filter(medical_history_id=history_id)
            else:
                queryset = Allergy.objects.all()
        else:
            return Allergy.objects.none()
        
        # Filter by severity
        severity = self.request.query_params.get('severity', None)
        if severity:
            queryset = queryset.filter(severity=severity)
        
        # Filter by type
        allergy_type = self.request.query_params.get('type', None)
        if allergy_type:
            queryset = queryset.filter(allergy_type=allergy_type)
        
        return queryset
    
    def perform_create(self, serializer):
        user = self.request.user
        if user.role == 'patient':
            try:
                serializer.save(medical_history=user.medical_history)
            except MedicalHistory.DoesNotExist:
                raise serializers.ValidationError({'medical_history': 'Create medical history first.'})
        else:
            mh_id = self.request.data.get('medical_history')
            if not mh_id:
                raise serializers.ValidationError({'medical_history': 'This field is required.'})
            serializer.save(medical_history=get_object_or_404(MedicalHistory, pk=mh_id))


class SurgeryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing previous surgeries.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = SurgerySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['procedure_name', 'surgeon', 'hospital']
    ordering = ['-surgery_date']
    
    def get_queryset(self):
        """Return surgeries for user's medical history"""
        user = self.request.user
        
        if user.role == 'patient':
            try:
                medical_history = user.medical_history
                return Surgery.objects.filter(medical_history=medical_history)
            except MedicalHistory.DoesNotExist:
                return Surgery.objects.none()
        elif user.role == 'dentist':
            history_id = self.request.query_params.get('medical_history', None)
            if history_id:
                return Surgery.objects.filter(medical_history_id=history_id)
            return Surgery.objects.all()
        
        return Surgery.objects.none()
    
    def perform_create(self, serializer):
        user = self.request.user
        if user.role == 'patient':
            try:
                serializer.save(medical_history=user.medical_history)
            except MedicalHistory.DoesNotExist:
                raise serializers.ValidationError({'medical_history': 'Create medical history first.'})
        else:
            mh_id = self.request.data.get('medical_history')
            if not mh_id:
                raise serializers.ValidationError({'medical_history': 'This field is required.'})
            serializer.save(medical_history=get_object_or_404(MedicalHistory, pk=mh_id))
