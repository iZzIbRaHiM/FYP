from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.accounts.models import UserProfile

User = get_user_model()


class Command(BaseCommand):
    help = 'Creates test users for development (patient, dentist, admin)'

    def handle(self, *args, **kwargs):
        users_data = [
            {
                'username': 'patient_john',
                'email': 'patient@test.com',
                'password': 'Test1234!',
                'first_name': 'John',
                'last_name': 'Doe',
                'role': 'patient',
                'phone': '+1234567890',
            },
            {
                'username': 'dentist_sarah',
                'email': 'dentist@test.com',
                'password': 'Test1234!',
                'first_name': 'Sarah',
                'last_name': 'Smith',
                'role': 'dentist',
                'phone': '+1987654321',
            },
            {
                'username': 'admin_user',
                'email': 'admin@test.com',
                'password': 'Test1234!',
                'first_name': 'Admin',
                'last_name': 'User',
                'role': 'admin',
                'phone': '+1122334455',
                'is_staff': True,
                'is_superuser': True,
            },
        ]

        created_count = 0
        skipped_count = 0

        for user_data in users_data:
            email = user_data['email']
            username = user_data['username']
            
            if User.objects.filter(email=email).exists():
                self.stdout.write(
                    self.style.WARNING(f'User {email} already exists, skipping...')
                )
                skipped_count += 1
                continue

            # Extract password
            password = user_data.pop('password')
            
            # Create user
            user = User.objects.create_user(password=password, **user_data)
            user.is_verified = True
            user.save()

            # Create profile
            UserProfile.objects.get_or_create(user=user)

            self.stdout.write(
                self.style.SUCCESS(
                    f'✓ Created {user.role} user: {email} (password: {password})'
                )
            )
            created_count += 1

        self.stdout.write('')
        self.stdout.write(
            self.style.SUCCESS(
                f'Summary: Created {created_count} users, Skipped {skipped_count} users'
            )
        )
        
        if created_count > 0:
            self.stdout.write('')
            self.stdout.write(self.style.SUCCESS('Test Users Created:'))
            self.stdout.write('  Patient: patient@test.com / Test1234!')
            self.stdout.write('  Dentist: dentist@test.com / Test1234!')
            self.stdout.write('  Admin:   admin@test.com / Test1234!')

