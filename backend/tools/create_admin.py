#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
django.setup()

from apps.accounts.models import User

# Check if admin already exists
if User.objects.filter(email='admin@biteai.com').exists():
    print('❌ Admin user already exists!')
    admin = User.objects.get(email='admin@biteai.com')
    print(f'✅ Email: {admin.email}')
    print(f'✅ Username: {admin.username}')
    print(f'✅ Role: {admin.role}')
    print('\nUse these credentials to login:')
    print('Email: admin@biteai.com')
    print('Password: admin123 (if not changed)')
else:
    # Create superuser
    User.objects.create_superuser(
        username='admin',
        email='admin@biteai.com',
        password='admin123',
        first_name='Admin',
        last_name='User',
        role='admin'
    )
    print('✅ Superuser created successfully!')
    print('\n📋 Login Credentials:')
    print('='*50)
    print('Email:    admin@biteai.com')
    print('Username: admin')
    print('Password: admin123')
    print('='*50)
    print('\n🌐 Access URLs:')
    print('Django Admin: http://127.0.0.1:8000/admin')
    print('Frontend App: http://localhost:3000')
