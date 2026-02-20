from rest_framework import serializers
from django.utils import timezone
from datetime import datetime, timedelta
from .models import Appointment, AppointmentSlot
from apps.accounts.serializers import UserSerializer


class AppointmentSlotSerializer(serializers.ModelSerializer):
    """Serializer for dentist appointment slots"""
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True)
    day_name = serializers.CharField(source='get_day_of_week_display', read_only=True)
    
    class Meta:
        model = AppointmentSlot
        fields = [
            'id', 'dentist', 'dentist_name', 'day_of_week', 'day_name',
            'start_time', 'end_time', 'is_available', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AppointmentSerializer(serializers.ModelSerializer):
    """Serializer for appointments"""
    # Nested user objects for consistency
    patient = UserSerializer(read_only=True)
    dentist = UserSerializer(read_only=True)
    
    # Legacy fields for backward compatibility
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    patient_email = serializers.EmailField(source='patient.email', read_only=True)
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True)
    dentist_email = serializers.EmailField(source='dentist.email', read_only=True)
    
    is_past = serializers.BooleanField(read_only=True)
    is_upcoming = serializers.BooleanField(read_only=True)
    appointment_type_display = serializers.CharField(source='get_appointment_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_email',
            'dentist', 'dentist_name', 'dentist_email',
            'appointment_date', 'appointment_time', 'duration_minutes',
            'appointment_type', 'appointment_type_display',
            'status', 'status_display',
            'reason', 'notes',
            'reminder_sent', 'reminder_sent_at',
            'is_past', 'is_upcoming',
            'created_at', 'updated_at', 'created_by'
        ]
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'created_by',
            'reminder_sent', 'reminder_sent_at'
        ]
    
    def validate(self, data):
        """Validate appointment data"""
        appointment_date = data.get('appointment_date')
        appointment_time = data.get('appointment_time')
        dentist = data.get('dentist')
        
        # Check if date is not in the past
        if appointment_date and appointment_date < timezone.now().date():
            raise serializers.ValidationError({
                'appointment_date': 'Cannot book appointments in the past.'
            })
        
        # Check for conflicting appointments (for updates, exclude current instance)
        if appointment_date and appointment_time and dentist:
            conflict_query = Appointment.objects.filter(
                dentist=dentist,
                appointment_date=appointment_date,
                appointment_time=appointment_time,
                status__in=['scheduled', 'confirmed']
            )
            
            # Exclude current instance for updates
            if self.instance:
                conflict_query = conflict_query.exclude(pk=self.instance.pk)
            
            if conflict_query.exists():
                raise serializers.ValidationError({
                    'appointment_time': 'This time slot is already booked.'
                })
        
        return data
    
    def create(self, validated_data):
        """Create appointment with current user as created_by"""
        user = self.context['request'].user
        validated_data['created_by'] = user
        return super().create(validated_data)


class AppointmentDetailSerializer(AppointmentSerializer):
    """Detailed serializer with related user information"""
    patient = UserSerializer(read_only=True)
    dentist = UserSerializer(read_only=True)
    created_by_info = UserSerializer(source='created_by', read_only=True)
    
    class Meta(AppointmentSerializer.Meta):
        fields = AppointmentSerializer.Meta.fields + ['patient', 'dentist', 'created_by_info']


class AppointmentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating appointments (patient view)"""
    
    class Meta:
        model = Appointment
        fields = [
            'dentist', 'appointment_date', 'appointment_time',
            'appointment_type', 'reason', 'duration_minutes'
        ]
    
    def validate(self, data):
        """Validate appointment booking"""
        appointment_date = data.get('appointment_date')
        appointment_time = data.get('appointment_time')
        dentist = data.get('dentist')
        
        # Check if date is not in the past
        if appointment_date < timezone.now().date():
            raise serializers.ValidationError({
                'appointment_date': 'Cannot book appointments in the past.'
            })
        
        # Check if time slot is available
        conflict = Appointment.objects.filter(
            dentist=dentist,
            appointment_date=appointment_date,
            appointment_time=appointment_time,
            status__in=['scheduled', 'confirmed']
        ).exists()
        
        if conflict:
            raise serializers.ValidationError({
                'appointment_time': 'This time slot is already booked. Please choose another time.'
            })
        
        return data
    
    def create(self, validated_data):
        """Create appointment with current user as patient"""
        user = self.context['request'].user
        validated_data['patient'] = user
        validated_data['created_by'] = user
        validated_data['status'] = 'scheduled'
        return super().create(validated_data)


class DentistAppointmentCreateSerializer(serializers.ModelSerializer):
    """Serializer for dentists creating appointments for patients"""
    
    class Meta:
        model = Appointment
        fields = [
            'patient', 'appointment_date', 'appointment_time',
            'appointment_type', 'reason', 'notes', 'duration_minutes', 'status'
        ]
    
    def validate(self, data):
        """Validate appointment booking"""
        appointment_date = data.get('appointment_date')
        appointment_time = data.get('appointment_time')
        patient = data.get('patient')
        
        # Check if date is not in the past
        if appointment_date < timezone.now().date():
            raise serializers.ValidationError({
                'appointment_date': 'Cannot book appointments in the past.'
            })
        
        # Dentist will be set from request.user in create method
        # We'll check conflicts there
        
        return data
    
    def create(self, validated_data):
        """Create appointment with current user (dentist) as the dentist"""
        user = self.context['request'].user
        
        # Set dentist to the current user (the dentist creating the appointment)
        validated_data['dentist'] = user
        validated_data['created_by'] = user
        
        # Check for conflicts with the dentist's schedule
        conflict = Appointment.objects.filter(
            dentist=user,
            appointment_date=validated_data['appointment_date'],
            appointment_time=validated_data['appointment_time'],
            status__in=['scheduled', 'confirmed']
        ).exists()
        
        if conflict:
            raise serializers.ValidationError({
                'appointment_time': 'This time slot is already booked. Please choose another time.'
            })
        
        # Set default status if not provided
        if 'status' not in validated_data:
            validated_data['status'] = 'scheduled'
        
        return super().create(validated_data)
