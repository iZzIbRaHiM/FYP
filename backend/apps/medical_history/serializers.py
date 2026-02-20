"""
Medical History Serializers
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    MedicalHistory,
    MedicalCondition,
    Medication,
    Allergy,
    Surgery
)

User = get_user_model()


class MedicalConditionSerializer(serializers.ModelSerializer):
    """Serializer for medical conditions"""
    
    class Meta:
        model = MedicalCondition
        fields = [
            'id', 'name', 'diagnosed_date', 'is_current',
            'severity', 'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class MedicationSerializer(serializers.ModelSerializer):
    """Serializer for medications"""
    
    class Meta:
        model = Medication
        fields = [
            'id', 'name', 'dosage', 'frequency', 'start_date',
            'end_date', 'is_current', 'prescribed_by', 'purpose',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AllergySerializer(serializers.ModelSerializer):
    """Serializer for allergies"""
    
    allergy_type_display = serializers.CharField(
        source='get_allergy_type_display',
        read_only=True
    )
    severity_display = serializers.CharField(
        source='get_severity_display',
        read_only=True
    )
    
    class Meta:
        model = Allergy
        fields = [
            'id', 'allergen', 'allergy_type', 'allergy_type_display',
            'severity', 'severity_display', 'reaction', 'diagnosed_date',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SurgerySerializer(serializers.ModelSerializer):
    """Serializer for surgeries"""
    
    class Meta:
        model = Surgery
        fields = [
            'id', 'procedure_name', 'surgery_date', 'surgeon',
            'hospital', 'complications', 'notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class MedicalHistorySerializer(serializers.ModelSerializer):
    """Comprehensive serializer for medical history"""
    
    # Nested relationships
    conditions = MedicalConditionSerializer(many=True, read_only=True)
    medications = MedicationSerializer(many=True, read_only=True)
    allergies = AllergySerializer(many=True, read_only=True)
    surgeries = SurgerySerializer(many=True, read_only=True)
    
    # Display fields
    patient_name = serializers.CharField(
        source='patient.get_full_name',
        read_only=True
    )
    reviewed_by_name = serializers.CharField(
        source='reviewed_by.get_full_name',
        read_only=True,
        allow_null=True
    )
    blood_type_display = serializers.CharField(
        source='get_blood_type_display',
        read_only=True
    )
    smoking_status_display = serializers.CharField(
        source='get_smoking_status_display',
        read_only=True
    )
    alcohol_consumption_display = serializers.CharField(
        source='get_alcohol_consumption_display',
        read_only=True
    )
    
    # BMI calculation
    bmi = serializers.SerializerMethodField()
    
    class Meta:
        model = MedicalHistory
        fields = [
            'id', 'patient', 'patient_name',
            
            # Emergency Contact
            'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship',
            
            # Medical Information
            'blood_type', 'blood_type_display',
            
            # Vital Statistics
            'height', 'weight', 'bmi',
            
            # Habits
            'smoking_status', 'smoking_status_display', 'smoking_frequency',
            'alcohol_consumption', 'alcohol_consumption_display',
            
            # Dental Specific
            'previous_dental_issues', 'dental_anxiety', 'gum_bleeding',
            'tooth_sensitivity', 'jaw_pain', 'grinding_teeth',
            
            # Pregnancy
            'is_pregnant', 'pregnancy_trimester',
            
            # Additional
            'additional_notes',
            
            # Nested Data
            'conditions', 'medications', 'allergies', 'surgeries',
            
            # Metadata
            'completed', 'last_reviewed', 'reviewed_by', 'reviewed_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'patient', 'last_reviewed', 'reviewed_by',
            'created_at', 'updated_at'
        ]
    
    def get_bmi(self, obj):
        """Calculate BMI if height and weight are available"""
        if obj.height and obj.weight:
            height_m = float(obj.height) / 100  # Convert cm to meters
            bmi = float(obj.weight) / (height_m ** 2)
            return round(bmi, 2)
        return None


class MedicalHistoryCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating medical history with nested data"""
    
    # Writable nested fields
    conditions = MedicalConditionSerializer(many=True, required=False)
    medications = MedicationSerializer(many=True, required=False)
    allergies = AllergySerializer(many=True, required=False)
    surgeries = SurgerySerializer(many=True, required=False)
    
    class Meta:
        model = MedicalHistory
        fields = [
            'id', 'patient',
            'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship',
            'blood_type', 'height', 'weight',
            'smoking_status', 'smoking_frequency',
            'alcohol_consumption',
            'previous_dental_issues', 'dental_anxiety', 'gum_bleeding',
            'tooth_sensitivity', 'jaw_pain', 'grinding_teeth',
            'is_pregnant', 'pregnancy_trimester',
            'additional_notes', 'completed',
            'conditions', 'medications', 'allergies', 'surgeries'
        ]
        read_only_fields = ['id']
    
    def create(self, validated_data):
        """Create medical history with nested relationships"""
        conditions_data = validated_data.pop('conditions', [])
        medications_data = validated_data.pop('medications', [])
        allergies_data = validated_data.pop('allergies', [])
        surgeries_data = validated_data.pop('surgeries', [])
        
        medical_history = MedicalHistory.objects.create(**validated_data)
        
        # Create nested objects
        for condition_data in conditions_data:
            MedicalCondition.objects.create(
                medical_history=medical_history,
                **condition_data
            )
        
        for medication_data in medications_data:
            Medication.objects.create(
                medical_history=medical_history,
                **medication_data
            )
        
        for allergy_data in allergies_data:
            Allergy.objects.create(
                medical_history=medical_history,
                **allergy_data
            )
        
        for surgery_data in surgeries_data:
            Surgery.objects.create(
                medical_history=medical_history,
                **surgery_data
            )
        
        return medical_history
    
    def update(self, instance, validated_data):
        """Update medical history with nested relationships"""
        conditions_data = validated_data.pop('conditions', None)
        medications_data = validated_data.pop('medications', None)
        allergies_data = validated_data.pop('allergies', None)
        surgeries_data = validated_data.pop('surgeries', None)
        
        # Update main instance
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update nested objects if provided
        if conditions_data is not None:
            instance.conditions.all().delete()
            for condition_data in conditions_data:
                MedicalCondition.objects.create(
                    medical_history=instance,
                    **condition_data
                )
        
        if medications_data is not None:
            instance.medications.all().delete()
            for medication_data in medications_data:
                Medication.objects.create(
                    medical_history=instance,
                    **medication_data
                )
        
        if allergies_data is not None:
            instance.allergies.all().delete()
            for allergy_data in allergies_data:
                Allergy.objects.create(
                    medical_history=instance,
                    **allergy_data
                )
        
        if surgeries_data is not None:
            instance.surgeries.all().delete()
            for surgery_data in surgeries_data:
                Surgery.objects.create(
                    medical_history=instance,
                    **surgery_data
                )
        
        return instance


class MedicalHistorySummarySerializer(serializers.ModelSerializer):
    """Lightweight serializer for medical history listing"""
    
    patient_name = serializers.CharField(
        source='patient.get_full_name',
        read_only=True
    )
    conditions_count = serializers.SerializerMethodField()
    medications_count = serializers.SerializerMethodField()
    allergies_count = serializers.SerializerMethodField()
    
    class Meta:
        model = MedicalHistory
        fields = [
            'id', 'patient', 'patient_name', 'blood_type',
            'completed', 'last_reviewed',
            'conditions_count', 'medications_count', 'allergies_count',
            'updated_at'
        ]
    
    def get_conditions_count(self, obj):
        return obj.conditions.filter(is_current=True).count()
    
    def get_medications_count(self, obj):
        return obj.medications.filter(is_current=True).count()
    
    def get_allergies_count(self, obj):
        return obj.allergies.count()
