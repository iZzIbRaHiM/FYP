"""
Signals for messaging app to create notifications on new messages.
"""
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Message, MessageNotification


@receiver(post_save, sender=Message)
def create_notifications_on_message(sender, instance: Message, created: bool, **kwargs):
    if not created:
        return
    try:
        participants = instance.conversation.participants.exclude(id=instance.sender_id)
        for participant in participants:
            MessageNotification.objects.create(
                message=instance,
                conversation=instance.conversation,
                user=participant,
                notification_type='new_message'
            )
    except Exception:
        # Avoid breaking message flow due to notification issues
        pass
