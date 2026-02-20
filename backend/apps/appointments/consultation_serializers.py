"""
Serializers for consultation notes.
"""
from rest_framework import serializers
from .consultation_models import ConsultationNote, TreatmentPlanItem
from apps.accounts.serializers import UserSerializer


class TreatmentPlanItemSerializer(serializers.ModelSerializer):
    """Serializer for treatment plan items."""
    
    class Meta:
        model = TreatmentPlanItem
        fields = [
            'id', 'procedure_name', 'procedure_code', 'description',
            'priority', 'estimated_duration', 'scheduled_date',
            'estimated_cost', 'status', 'completion_date',
            'completion_notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ConsultationNoteSerializer(serializers.ModelSerializer):
    """Basic serializer for consultation notes."""
    
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    appointment_date = serializers.DateField(
        source='appointment.appointment_date',
        read_only=True
    )
    
    class Meta:
        model = ConsultationNote
        fields = [
            'id', 'appointment', 'dentist', 'patient',
            'dentist_name', 'patient_name', 'appointment_date',
            'chief_complaint', 'diagnosis', 'treatment_plan',
            'follow_up_required', 'follow_up_date', 'urgency_level',
            'shared_with_patient', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'dentist', 'patient', 'created_at', 'updated_at']


class ConsultationNoteDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for consultation notes with nested data."""
    
    dentist = UserSerializer(read_only=True)
    patient = UserSerializer(read_only=True)
    treatment_items = TreatmentPlanItemSerializer(many=True, read_only=True)
    appointment_details = serializers.SerializerMethodField()
    
    class Meta:
        model = ConsultationNote
        fields = [
            'id', 'appointment', 'dentist', 'patient',
            'appointment_details', 'chief_complaint', 'clinical_findings',
            'oral_hygiene_status', 'blood_pressure', 'pulse_rate',
            'temperature', 'diagnosis', 'differential_diagnosis',
            'severity_assessment', 'treatment_plan', 'procedures_performed',
            'medications_prescribed', 'follow_up_required', 'follow_up_date',
            'follow_up_instructions', 'home_care_instructions',
            'urgency_level', 'estimated_cost', 'attachments',
            'treatment_items', 'is_private', 'shared_with_patient',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'dentist', 'patient', 'created_at', 'updated_at']
    
    def get_appointment_details(self, obj):
        """Get basic appointment information."""
        return {
            'id': str(obj.appointment.id),
            'date': obj.appointment.appointment_date,
            'time': obj.appointment.appointment_time,
            'type': obj.appointment.get_appointment_type_display()
        }


class ConsultationNoteCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating consultation notes."""
    
    treatment_items = TreatmentPlanItemSerializer(many=True, required=False)
    
    class Meta:
        model = ConsultationNote
        fields = [
            'appointment', 'chief_complaint', 'clinical_findings',
            'oral_hygiene_status', 'blood_pressure', 'pulse_rate',
            'temperature', 'diagnosis', 'differential_diagnosis',
            'severity_assessment', 'treatment_plan', 'procedures_performed',
            'medications_prescribed', 'follow_up_required', 'follow_up_date',
            'follow_up_instructions', 'home_care_instructions',
            'urgency_level', 'estimated_cost', 'attachments',
            'treatment_items', 'is_private', 'shared_with_patient'
        ]
    
    def validate_appointment(self, value):
        """Validate that appointment belongs to the requesting dentist."""
        request = self.context.get('request')
        if request and request.user.role == 'dentist':
            if value.dentist != request.user:
                raise serializers.ValidationError(
                    "You can only create notes for your own appointments."
                )
        
        # Check if consultation note already exists
        if hasattr(value, 'consultation_note'):
            raise serializers.ValidationError(
                "A consultation note already exists for this appointment."
            )
        
        return value
    
    def create(self, validated_data):
        """Create consultation note with treatment items."""
        treatment_items_data = validated_data.pop('treatment_items', [])
        
        # Set dentist and patient from appointment
        appointment = validated_data['appointment']
        validated_data['dentist'] = appointment.dentist
        validated_data['patient'] = appointment.patient
        
        consultation_note = ConsultationNote.objects.create(**validated_data)
        
        # Create treatment items
        for item_data in treatment_items_data:
            TreatmentPlanItem.objects.create(
                consultation_note=consultation_note,
                **item_data
            )
        
        return consultation_note
    
    def update(self, instance, validated_data):
        """Update consultation note and treatment items."""
        treatment_items_data = validated_data.pop('treatment_items', None)
        
        # Update consultation note fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update treatment items if provided
        if treatment_items_data is not None:
            # Delete existing items
            instance.treatment_items.all().delete()
            # Create new items
            for item_data in treatment_items_data:
                TreatmentPlanItem.objects.create(
                    consultation_note=instance,
                    **item_data
                )
        
        return instance
