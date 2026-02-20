"""
Appointment management services with conflict detection and reminders.
"""
import logging
from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Q
from rest_framework.exceptions import ValidationError
from apps.appointments.models import Appointment
from apps.notifications.models import Notification

logger = logging.getLogger(__name__)


class AppointmentService:
    """Service class for appointment management"""
    
    @staticmethod
    def check_availability(dentist, date, time, duration=30, exclude_appointment_id=None):
        """
        Check if a time slot is available for a dentist.
        
        Args:
            dentist: User object (dentist)
            date: appointment date
            time: appointment time
            duration: appointment duration in minutes
            exclude_appointment_id: Optional ID to exclude (for rescheduling)
        
        Returns:
            tuple: (is_available: bool, conflicts: QuerySet)
        """
        try:
            # Calculate end time
            start_datetime = timezone.datetime.combine(date, time)
            end_datetime = start_datetime + timedelta(minutes=duration)
            end_time = end_datetime.time()
            
            # Query for conflicts
            conflicts = Appointment.objects.filter(
                dentist=dentist,
                appointment_date=date,
                status__in=['scheduled', 'confirmed']
            ).filter(
                Q(appointment_time__lt=end_time, appointment_time__gte=time) |
                Q(appointment_time__lte=time, 
                  appointment_time__gte=(start_datetime - timedelta(minutes=duration)).time())
            )
            
            # Exclude current appointment if rescheduling
            if exclude_appointment_id:
                conflicts = conflicts.exclude(id=exclude_appointment_id)
            
            is_available = not conflicts.exists()
            
            return is_available, conflicts
        
        except Exception as e:
            logger.error(f"Error checking availability: {str(e)}", exc_info=True)
            raise ValidationError(f"Failed to check availability: {str(e)}")
    
    @staticmethod
    def get_available_slots(dentist, date, slot_duration=30, working_hours=None):
        """
        Get all available time slots for a dentist on a given date.
        
        Args:
            dentist: User object (dentist)
            date: date to check
            slot_duration: duration of each slot in minutes
            working_hours: tuple of (start_hour, end_hour), defaults to (9, 17)
        
        Returns:
            list: List of available time slots
        """
        if working_hours is None:
            working_hours = (9, 17)  # 9 AM to 5 PM
        
        start_hour, end_hour = working_hours
        available_slots = []
        
        # Create time slots
        current_time = timezone.datetime.combine(
            date, 
            timezone.datetime.min.time().replace(hour=start_hour)
        )
        end_time = timezone.datetime.combine(
            date,
            timezone.datetime.min.time().replace(hour=end_hour)
        )
        
        while current_time < end_time:
            is_available, _ = AppointmentService.check_availability(
                dentist,
                date,
                current_time.time(),
                slot_duration
            )
            
            if is_available:
                available_slots.append({
                    'time': current_time.time().strftime('%H:%M'),
                    'time_obj': current_time.time(),
                    'datetime': current_time,
                    'available': True
                })
            
            current_time += timedelta(minutes=slot_duration)
        
        return available_slots
    
    @staticmethod
    def create_appointment(patient, dentist, date, time, **kwargs):
        """
        Create a new appointment with conflict checking.
        
        Returns:
            Appointment object
        """
        duration = kwargs.get('duration_minutes', 30)
        
        # Check availability
        is_available, conflicts = AppointmentService.check_availability(
            dentist, date, time, duration
        )
        
        if not is_available:
            conflict_times = [
                f"{c.appointment_time.strftime('%H:%M')}" for c in conflicts
            ]
            raise ValidationError(
                f"Time slot not available. Conflicts with appointments at: {', '.join(conflict_times)}"
            )
        
        # Check if appointment is in the past
        appointment_datetime = timezone.make_aware(
            datetime.combine(date, time)
        )
        if appointment_datetime < timezone.now():
            raise ValidationError("Cannot create appointments in the past")
        
        # Create appointment
        appointment = Appointment.objects.create(
            patient=patient,
            dentist=dentist,
            appointment_date=date,
            appointment_time=time,
            duration_minutes=duration,
            appointment_type=kwargs.get('appointment_type', 'checkup'),
            reason=kwargs.get('reason', ''),
            notes=kwargs.get('notes', ''),
            status='scheduled',
            created_by=kwargs.get('created_by', patient)
        )
        
        logger.info(f"Appointment created: ID={appointment.id}, dentist={dentist.email}, patient={patient.email}")
        
        # Create notifications
        AppointmentService.send_appointment_notification(appointment, 'created')
        
        return appointment
    
    @staticmethod
    def reschedule_appointment(appointment, new_date, new_time):
        """
        Reschedule an existing appointment.
        
        Returns:
            Updated Appointment object
        """
        # Check new availability
        is_available, conflicts = AppointmentService.check_availability(
            appointment.dentist,
            new_date,
            new_time,
            appointment.duration_minutes,
            exclude_appointment_id=appointment.id
        )
        
        if not is_available:
            conflict_times = [
                f"{c.appointment_time.strftime('%H:%M')}" for c in conflicts
            ]
            raise ValidationError(
                f"New time slot not available. Conflicts with: {', '.join(conflict_times)}"
            )
        
        # Save old details for notification
        old_date = appointment.appointment_date
        old_time = appointment.appointment_time
        
        # Update appointment
        appointment.appointment_date = new_date
        appointment.appointment_time = new_time
        appointment.status = 'rescheduled'
        appointment.save()
        
        logger.info(
            f"Appointment rescheduled: ID={appointment.id}, "
            f"from {old_date} {old_time} to {new_date} {new_time}"
        )
        
        # Send notifications
        AppointmentService.send_appointment_notification(
            appointment, 
            'rescheduled',
            old_date=old_date,
            old_time=old_time
        )
        
        return appointment
    
    @staticmethod
    def cancel_appointment(appointment, cancelled_by, reason=''):
        """
        Cancel an appointment.
        """
        appointment.status = 'cancelled'
        appointment.notes = f"{appointment.notes}\nCancelled by: {cancelled_by.get_full_name()}. Reason: {reason}"
        appointment.save()
        
        logger.info(f"Appointment cancelled: ID={appointment.id}, by={cancelled_by.email}")
        
        # Send notifications
        AppointmentService.send_appointment_notification(
            appointment,
            'cancelled',
            reason=reason
        )
        
        return appointment
    
    @staticmethod
    def send_appointment_notification(appointment, action, **kwargs):
        """
        Send notifications for appointment actions.
        """
        try:
            # Notification for patient
            patient_message = AppointmentService._get_notification_message(
                appointment, action, 'patient', **kwargs
            )
            Notification.objects.create(
                user=appointment.patient,
                title=f"Appointment {action.title()}",
                message=patient_message,
                notification_type='appointment',
                related_object_id=str(appointment.id)
            )
            
            # Notification for dentist
            dentist_message = AppointmentService._get_notification_message(
                appointment, action, 'dentist', **kwargs
            )
            Notification.objects.create(
                user=appointment.dentist,
                title=f"Appointment {action.title()}",
                message=dentist_message,
                notification_type='appointment',
                related_object_id=str(appointment.id)
            )
            
            logger.info(f"Notifications sent for appointment {appointment.id}, action={action}")
        
        except Exception as e:
            logger.error(f"Failed to send appointment notifications: {str(e)}", exc_info=True)
    
    @staticmethod
    def _get_notification_message(appointment, action, recipient_type, **kwargs):
        """Generate notification message based on action and recipient"""
        messages = {
            'created': {
                'patient': f"Your appointment with Dr. {appointment.dentist.get_full_name()} has been scheduled for {appointment.appointment_date} at {appointment.appointment_time}.",
                'dentist': f"New appointment scheduled with {appointment.patient.get_full_name()} on {appointment.appointment_date} at {appointment.appointment_time}."
            },
            'rescheduled': {
                'patient': f"Your appointment has been rescheduled from {kwargs.get('old_date')} {kwargs.get('old_time')} to {appointment.appointment_date} {appointment.appointment_time}.",
                'dentist': f"Appointment with {appointment.patient.get_full_name()} has been rescheduled to {appointment.appointment_date} {appointment.appointment_time}."
            },
            'cancelled': {
                'patient': f"Your appointment on {appointment.appointment_date} at {appointment.appointment_time} has been cancelled.",
                'dentist': f"Appointment with {appointment.patient.get_full_name()} on {appointment.appointment_date} has been cancelled."
            },
            'reminder': {
                'patient': f"Reminder: You have an appointment with Dr. {appointment.dentist.get_full_name()} tomorrow at {appointment.appointment_time}.",
                'dentist': f"Reminder: You have an appointment with {appointment.patient.get_full_name()} tomorrow at {appointment.appointment_time}."
            }
        }
        
        return messages.get(action, {}).get(recipient_type, '')
    
    @staticmethod
    def send_reminders():
        """
        Send reminders for appointments happening tomorrow.
        Called by Celery task.
        """
        tomorrow = timezone.now().date() + timedelta(days=1)
        
        appointments = Appointment.objects.filter(
            appointment_date=tomorrow,
            status__in=['scheduled', 'confirmed'],
            reminder_sent=False
        )
        
        count = 0
        for appointment in appointments:
            AppointmentService.send_appointment_notification(appointment, 'reminder')
            appointment.reminder_sent = True
            appointment.reminder_sent_at = timezone.now()
            appointment.save(update_fields=['reminder_sent', 'reminder_sent_at'])
            count += 1
        
        logger.info(f"Sent {count} appointment reminders for {tomorrow}")
        return count
