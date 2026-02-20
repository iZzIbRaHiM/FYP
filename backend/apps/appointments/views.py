from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q
from datetime import datetime, timedelta
from .models import Appointment, AppointmentSlot
from .serializers import (
    AppointmentSerializer,
    AppointmentDetailSerializer,
    AppointmentCreateSerializer,
    DentistAppointmentCreateSerializer,
    AppointmentSlotSerializer
)
from apps.audit.models import log_user_action


class AppointmentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing appointments.
    
    Patients can:
    - Create appointments for themselves
    - View their own appointments
    - Cancel/reschedule their appointments
    
    Dentists can:
    - View all their appointments
    - Update appointment status and notes
    - Manage appointment slots
    
    Admins can:
    - View all appointments
    - Full CRUD operations
    """
    queryset = Appointment.objects.select_related('patient', 'dentist', 'created_by')
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['patient__first_name', 'patient__last_name', 'patient__email', 'reason']
    ordering_fields = ['appointment_date', 'appointment_time', 'created_at']
    ordering = ['-appointment_date', '-appointment_time']
    
    def get_serializer_class(self):
        if self.action == 'create':
            # Use different serializers based on user role
            user = self.request.user
            if user.role == 'dentist':
                return DentistAppointmentCreateSerializer
            else:
                return AppointmentCreateSerializer
        elif self.action == 'retrieve':
            return AppointmentDetailSerializer
        return AppointmentSerializer
    
    def get_queryset(self):
        """Filter appointments based on user role"""
        user = self.request.user
        queryset = super().get_queryset()
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            # Patients can only see their own appointments
            queryset = queryset.filter(patient=user)
        elif role == 'dentist':
            # Dentists can see appointments assigned to them
            queryset = queryset.filter(dentist=user)
        # Admins can see all appointments
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date:
            queryset = queryset.filter(appointment_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(appointment_date__lte=end_date)
        
        # Order by date and time
        queryset = queryset.order_by('appointment_date', 'appointment_time')
        
        return queryset
    
    @action(detail=False, methods=['get'])
    def upcoming(self, request):
        """Get upcoming appointments for the current user"""
        user = request.user
        today = timezone.now().date()
        
        upcoming_statuses = ['scheduled', 'confirmed', 'rescheduled']
        
        role = (getattr(user, 'role', '') or '').lower()
        if role == 'patient':
            appointments = Appointment.objects.filter(
                patient=user,
                appointment_date__gte=today,
                status__in=upcoming_statuses
            ).select_related('dentist').order_by('appointment_date', 'appointment_time')
        elif role == 'dentist':
            appointments = Appointment.objects.filter(
                dentist=user,
                appointment_date__gte=today,
                status__in=upcoming_statuses
            ).select_related('patient').order_by('appointment_date', 'appointment_time')
        else:
            appointments = Appointment.objects.filter(
                appointment_date__gte=today,
                status__in=upcoming_statuses
            ).select_related('patient', 'dentist').order_by('appointment_date', 'appointment_time')
        
        serializer = self.get_serializer(appointments, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def today(self, request):
        """Get today's appointments"""
        user = request.user
        today = timezone.now().date()
        
        if user.role == 'patient':
            appointments = Appointment.objects.filter(
                patient=user,
                appointment_date=today
            ).select_related('dentist')
        elif user.role == 'dentist':
            appointments = Appointment.objects.filter(
                dentist=user,
                appointment_date=today
            ).select_related('patient')
        else:
            appointments = Appointment.objects.filter(
                appointment_date=today
            ).select_related('patient', 'dentist')
        
        serializer = self.get_serializer(appointments, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel an appointment"""
        appointment = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'patient' and appointment.patient != user:
            return Response(
                {'error': 'You can only cancel your own appointments.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if appointment is in the future
        if appointment.is_past:
            return Response(
                {'error': 'Cannot cancel past appointments.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if already cancelled
        if appointment.status == 'cancelled':
            return Response(
                {'error': 'This appointment is already cancelled.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Cancel the appointment
        appointment.status = 'cancelled'
        appointment.save()
        
        # Audit log
        try:
            log_user_action(
                user=user,
                action='APPOINTMENT_CANCEL',
                resource='Appointment',
                resource_id=str(appointment.id),
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT'),
                status='success',
                details='Appointment cancelled by user'
            )
        except Exception:
            pass
        
        serializer = self.get_serializer(appointment)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def confirm(self, request, pk=None):
        """Confirm an appointment (dentist/admin only)"""
        appointment = self.get_object()
        user = request.user
        
        # Only dentists and admins can confirm
        if user.role not in ['dentist', 'admin']:
            return Response(
                {'error': 'Only dentists and administrators can confirm appointments.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Dentists can only confirm their own appointments
        if user.role == 'dentist' and appointment.dentist != user:
            return Response(
                {'error': 'You can only confirm your own appointments.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        appointment.status = 'confirmed'
        appointment.save()
        
        # Audit
        try:
            log_user_action(
                user=user,
                action='APPOINTMENT_CONFIRM',
                resource='Appointment',
                resource_id=str(appointment.id)
            )
        except Exception:
            pass
        
        serializer = self.get_serializer(appointment)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark appointment as completed (dentist/admin only)"""
        appointment = self.get_object()
        user = request.user
        
        # Only dentists and admins can complete
        if user.role not in ['dentist', 'admin']:
            return Response(
                {'error': 'Only dentists and administrators can complete appointments.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Dentists can only complete their own appointments
        if user.role == 'dentist' and appointment.dentist != user:
            return Response(
                {'error': 'You can only complete your own appointments.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        appointment.status = 'completed'
        appointment.save()
        
        # Add notes if provided
        notes = request.data.get('notes')
        if notes:
            appointment.notes = notes
            appointment.save()
        
        serializer = self.get_serializer(appointment)
        
        # Audit
        try:
            log_user_action(
                user=user,
                action='APPOINTMENT_COMPLETE',
                resource='Appointment',
                resource_id=str(appointment.id)
            )
        except Exception:
            pass
        
        return Response(serializer.data)


class AppointmentSlotViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing dentist appointment slots.
    Only dentists and admins can manage slots.
    """
    queryset = AppointmentSlot.objects.select_related('dentist')
    serializer_class = AppointmentSlotSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Filter slots based on user role"""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role == 'dentist':
            # Dentists can only see their own slots
            queryset = queryset.filter(dentist=user)
        
        # Filter by dentist
        dentist_id = self.request.query_params.get('dentist')
        if dentist_id:
            queryset = queryset.filter(dentist_id=dentist_id)
        
        # Filter by day of week
        day = self.request.query_params.get('day_of_week')
        if day:
            queryset = queryset.filter(day_of_week=day)
        
        return queryset
    
    @action(detail=False, methods=['get'])
    def available_times(self, request):
        """Get available appointment times for a specific dentist and date"""
        dentist_id = request.query_params.get('dentist')
        date_str = request.query_params.get('date')
        
        if not dentist_id or not date_str:
            return Response(
                {'error': 'Both dentist and date parameters are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            appointment_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            return Response(
                {'error': 'Invalid date format. Use YYYY-MM-DD.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get day of week (0=Monday, 6=Sunday)
        day_of_week = appointment_date.weekday()
        
        # Get available slots for this dentist and day
        slots = AppointmentSlot.objects.filter(
            dentist_id=dentist_id,
            day_of_week=day_of_week,
            is_available=True
        )
        
        # Get booked appointments for this dentist and date
        booked_times = Appointment.objects.filter(
            dentist_id=dentist_id,
            appointment_date=appointment_date,
            status__in=['scheduled', 'confirmed']
        ).values_list('appointment_time', flat=True)
        
        # Generate available time slots
        available_times = []
        for slot in slots:
            current_time = datetime.combine(appointment_date, slot.start_time)
            end_time = datetime.combine(appointment_date, slot.end_time)
            
            while current_time < end_time:
                if current_time.time() not in booked_times:
                    available_times.append(current_time.strftime('%H:%M'))
                current_time += timedelta(minutes=30)  # 30-minute intervals
        
        return Response({
            'date': date_str,
            'dentist_id': dentist_id,
            'available_times': sorted(available_times)
        })
