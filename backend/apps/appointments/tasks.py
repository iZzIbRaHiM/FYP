"""
Celery tasks for appointments and email notifications.
"""
from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
import logging

logger = logging.getLogger(__name__)


@shared_task
def send_appointment_reminder_email(appointment_id):
    """
    Send appointment reminder email to patient.
    Also sends real-time notification via WebSocket.
    
    Args:
        appointment_id: UUID of the appointment
    """
    from apps.appointments.models import Appointment
    from apps.notifications.services import notification_service
    
    try:
        appointment = Appointment.objects.select_related('patient', 'dentist').get(
            id=appointment_id
        )
        
        # Don't send if already sent or appointment is cancelled
        if appointment.reminder_sent or appointment.status == 'cancelled':
            return f"Skipped reminder for appointment {appointment_id}"
        
        # Send real-time notification
        notification_service.send_appointment_notification(
            user_id=str(appointment.patient.id),
            appointment_id=str(appointment.id),
            title="Appointment Reminder",
            message=f"Your appointment with Dr. {appointment.dentist.get_full_name()} is tomorrow at {appointment.appointment_time.strftime('%I:%M %p')}",
            priority='high'
        )
        
        # Prepare email
        subject = f"Reminder: Dental Appointment on {appointment.appointment_date}"
        
        message = f"""
Dear {appointment.patient.get_full_name()},

This is a reminder for your upcoming dental appointment:

Date: {appointment.appointment_date.strftime('%B %d, %Y')}
Time: {appointment.appointment_time.strftime('%I:%M %p')}
Dentist: Dr. {appointment.dentist.get_full_name()}
Type: {appointment.get_appointment_type_display()}

Please arrive 10 minutes early for check-in.

If you need to reschedule or cancel, please contact us at least 24 hours in advance.

Best regards,
BITE AI Dental Platform
        """
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.patient.email],
            fail_silently=False,
        )
        
        # Mark reminder as sent
        appointment.reminder_sent = True
        appointment.reminder_sent_at = timezone.now()
        appointment.save(update_fields=['reminder_sent', 'reminder_sent_at'])
        
        logger.info(f"Sent reminder email for appointment {appointment_id}")
        return f"Reminder sent for appointment {appointment_id}"
        
    except Appointment.DoesNotExist:
        logger.error(f"Appointment {appointment_id} not found")
        return f"Appointment {appointment_id} not found"
    except Exception as e:
        logger.error(f"Error sending reminder for appointment {appointment_id}: {str(e)}")
        raise


@shared_task
def send_appointment_confirmation_email(appointment_id):
    """
    Send appointment confirmation email immediately after booking.
    Also sends real-time notification via WebSocket.
    
    Args:
        appointment_id: UUID of the appointment
    """
    from apps.appointments.models import Appointment
    from apps.notifications.services import notification_service
    
    try:
        appointment = Appointment.objects.select_related('patient', 'dentist').get(
            id=appointment_id
        )
        
        # Send real-time notification
        notification_service.send_appointment_notification(
            user_id=str(appointment.patient.id),
            appointment_id=str(appointment.id),
            title="Appointment Confirmed",
            message=f"Your appointment with Dr. {appointment.dentist.get_full_name()} on {appointment.appointment_date.strftime('%B %d, %Y')} at {appointment.appointment_time.strftime('%I:%M %p')} has been confirmed.",
            priority='normal'
        )
        
        subject = f"Appointment Confirmed - {appointment.appointment_date}"
        
        message = f"""
Dear {appointment.patient.get_full_name()},

Your dental appointment has been confirmed:

Date: {appointment.appointment_date.strftime('%B %d, %Y')}
Time: {appointment.appointment_time.strftime('%I:%M %p')}
Dentist: Dr. {appointment.dentist.get_full_name()}
Type: {appointment.get_appointment_type_display()}
Duration: {appointment.duration_minutes} minutes

Location: {appointment.dentist.profile.clinic_address if hasattr(appointment.dentist, 'profile') else 'To be confirmed'}

You will receive a reminder email 24 hours before your appointment.

To view or manage your appointment, log in to your BITE AI account.

Best regards,
BITE AI Dental Platform
        """
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.patient.email],
            fail_silently=False,
        )
        
        logger.info(f"Sent confirmation email for appointment {appointment_id}")
        return f"Confirmation sent for appointment {appointment_id}"
        
    except Exception as e:
        logger.error(f"Error sending confirmation for appointment {appointment_id}: {str(e)}")
        raise


@shared_task
def send_daily_appointment_reminders():
    """
    Daily task to send reminders for appointments happening in 24 hours.
    Should be scheduled to run once per day.
    """
    from apps.appointments.models import Appointment
    
    tomorrow = timezone.now().date() + timedelta(days=1)
    
    # Get all appointments for tomorrow that haven't had reminders sent
    appointments = Appointment.objects.filter(
        appointment_date=tomorrow,
        reminder_sent=False,
        status__in=['scheduled', 'confirmed']
    ).select_related('patient', 'dentist')
    
    count = 0
    for appointment in appointments:
        send_appointment_reminder_email.delay(str(appointment.id))
        count += 1
    
    logger.info(f"Queued {count} appointment reminder emails")
    return f"Queued {count} reminder emails for {tomorrow}"


@shared_task
def send_consultation_note_notification(consultation_note_id):
    """
    Send notification to patient when consultation note is shared.
    
    Args:
        consultation_note_id: UUID of the consultation note
    """
    from apps.appointments.consultation_models import ConsultationNote
    from apps.notifications.services import notification_service
    
    try:
        note = ConsultationNote.objects.select_related('patient', 'dentist', 'appointment').get(
            id=consultation_note_id
        )
        
        if not note.shared_with_patient:
            return f"Note {consultation_note_id} is not shared with patient"
        
        # Send real-time notification
        notification_service.send_notification(
            user_id=str(note.patient.id),
            title="New Consultation Note Available",
            message=f"Dr. {note.dentist.get_full_name()} has shared a consultation note from your recent appointment.",
            notification_type='system',
            priority='normal',
            action_url=f'/appointments/{note.appointment.id}'
        )
        
        subject = "New Consultation Note Available"
        
        message = f"""
Dear {note.patient.get_full_name()},

Dr. {note.dentist.get_full_name()} has shared a consultation note from your recent appointment:

Appointment Date: {note.appointment.appointment_date}
Chief Complaint: {note.chief_complaint}
Diagnosis: {note.diagnosis}

{f'Follow-up Required: Yes, on {note.follow_up_date}' if note.follow_up_required else 'Follow-up Required: No'}

Please log in to your BITE AI account to view the complete consultation note and treatment plan.

Best regards,
BITE AI Dental Platform
        """
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[note.patient.email],
            fail_silently=False,
        )
        
        logger.info(f"Sent consultation note notification for {consultation_note_id}")
        return f"Notification sent for consultation note {consultation_note_id}"
        
    except Exception as e:
        logger.error(f"Error sending consultation note notification {consultation_note_id}: {str(e)}")
        raise


@shared_task
def cleanup_old_appointments():
    """
    Periodic task to mark old appointments as completed or no-show.
    Runs daily to maintain data integrity.
    """
    from apps.appointments.models import Appointment
    
    yesterday = timezone.now().date() - timedelta(days=1)
    
    # Mark old scheduled/confirmed appointments as no-show
    updated = Appointment.objects.filter(
        appointment_date__lt=yesterday,
        status__in=['scheduled', 'confirmed']
    ).update(status='no_show')
    
    logger.info(f"Marked {updated} old appointments as no-show")
    return f"Updated {updated} old appointments"
