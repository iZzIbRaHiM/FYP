# Generated manually for assigned_dentist field

from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0004_userprofile_notification_preferences_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='userprofile',
            name='assigned_dentist',
            field=models.ForeignKey(
                blank=True,
                help_text='Dentist assigned to this patient (for patients only).',
                limit_choices_to={'role': 'dentist'},
                null=True,
                on_delete=models.SET_NULL,
                related_name='assigned_patients',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
