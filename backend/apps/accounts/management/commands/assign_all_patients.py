"""
Assign all patients to a dentist (or to the first available dentist) so they show on dentist dashboard for revision.
Admins already see all patients in the backend; this command sets assigned_dentist for patients so dentists can see them.

Usage:
  python manage.py assign_all_patients
  python manage.py assign_all_patients --dentist-email dentist@example.com
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.accounts.models import UserProfile

User = get_user_model()


class Command(BaseCommand):
    help = "Assign all patients to the first available dentist (or to the given dentist by email). Admins already see all patients."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dentist-email",
            type=str,
            default=None,
            help="Email of the dentist to assign all patients to. If not set, uses the first active dentist.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Only print what would be done, do not save.",
        )

    def handle(self, *args, **options):
        dentist_email = options.get("dentist_email")
        dry_run = options.get("dry_run", False)

        dentist = None
        if dentist_email:
            try:
                dentist = User.objects.get(email=dentist_email, role="dentist", is_active=True)
            except User.DoesNotExist:
                self.stderr.write(self.style.ERROR(f"Dentist with email '{dentist_email}' not found or not active."))
                return
        else:
            dentist = User.objects.filter(role="dentist", is_active=True).first()
            if not dentist:
                self.stderr.write(self.style.ERROR("No active dentist found. Create a dentist user or use --dentist-email."))
                return

        patients = User.objects.filter(role="patient", is_active=True)
        updated = 0
        for user in patients:
            profile, _ = UserProfile.objects.get_or_create(user=user, defaults={})
            if profile.assigned_dentist_id != dentist.id:
                if not dry_run:
                    profile.assigned_dentist = dentist
                    profile.save()
                updated += 1

        if dry_run:
            self.stdout.write(self.style.WARNING(f"Dry run: would assign {patients.count()} patient(s) to dentist {dentist.email} ({updated} would be updated)."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Assigned {updated} patient(s) to dentist {dentist.email}. Admins can see all patients regardless."))
