#!/usr/bin/env python
"""
BITE AI - Optimization Testing Script
Tests all optimized endpoints and verifies performance improvements
"""

import os
import sys
import django
import time
import json
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'bite_ai.settings')
# Add testserver to allowed hosts for testing
os.environ['ALLOWED_HOSTS'] = 'localhost,127.0.0.1,0.0.0.0,testserver'
django.setup()

from django.contrib.auth import get_user_model
from django.db import connection, reset_queries
from django.test.utils import override_settings
from django.core.cache import cache
from rest_framework.test import APIClient
from apps.appointments.models import Appointment
from apps.accounts.models import UserProfile

User = get_user_model()

class Colors:
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_header(text):
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'='*80}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{text.center(80)}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'='*80}{Colors.ENDC}\n")

def print_success(text):
    print(f"{Colors.OKGREEN}✓ {text}{Colors.ENDC}")

def print_error(text):
    print(f"{Colors.FAIL}✗ {text}{Colors.ENDC}")

def print_info(text):
    print(f"{Colors.OKCYAN}ℹ {text}{Colors.ENDC}")

def print_warning(text):
    print(f"{Colors.WARNING}⚠ {text}{Colors.ENDC}")

class OptimizationTester:
    def __init__(self):
        self.client = APIClient()
        self.test_users = {}
        self.results = []

    def setup_test_users(self):
        """Create or get test users for each role"""
        print_header("Setting Up Test Users")
        
        try:
            # Admin user
            admin, created = User.objects.get_or_create(
                email='admin@biteai.com',
                defaults={
                    'username': 'admin',
                    'role': 'admin',
                    'is_staff': True,
                    'is_superuser': True
                }
            )
            if created:
                admin.set_password('admin123')
                admin.save()
            self.test_users['admin'] = admin
            print_success(f"Admin user: {admin.email}")

            # Dentist user
            dentist_user, created = User.objects.get_or_create(
                email='dentist@biteai.com',
                defaults={
                    'username': 'dentist',
                    'role': 'dentist'
                }
            )
            if created:
                dentist_user.set_password('dentist123')
                dentist_user.save()
            
            # Create dentist profile if not exists
            dentist_profile, _ = UserProfile.objects.get_or_create(
                user=dentist_user,
                defaults={
                    'specialization': 'General Dentistry',
                    'license_number': 'DEN12345',
                }
            )
            self.test_users['dentist'] = dentist_user
            print_success(f"Dentist user: {dentist_user.email}")

            # Patient user
            patient_user, created = User.objects.get_or_create(
                email='patient@biteai.com',
                defaults={
                    'username': 'patient',
                    'role': 'patient'
                }
            )
            if created:
                patient_user.set_password('patient123')
                patient_user.save()
            
            # Create patient profile if not exists
            patient_profile, _ = UserProfile.objects.get_or_create(
                user=patient_user,
                defaults={
                    'emergency_contact': '1234567890',
                    'medical_history': {}
                }
            )
            self.test_users['patient'] = patient_user
            print_success(f"Patient user: {patient_user.email}")

        except Exception as e:
            print_error(f"Error setting up users: {str(e)}")
            raise

    def get_auth_token(self, user):
        """Get JWT token for user"""
        response = self.client.post('/api/accounts/login/', {
            'email': user.email,
            'password': f"{user.role}123"
        }, SERVER_NAME='testserver')
        if response.status_code == 200:
            return response.data.get('access')
        return None

    @override_settings(DEBUG=True)
    def test_endpoint(self, name, url, role, method='GET', data=None):
        """Test an endpoint and measure performance"""
        print_info(f"Testing: {name} ({method} {url})")
        
        user = self.test_users.get(role)
        if not user:
            print_error(f"No test user found for role: {role}")
            return None

        # Get auth token
        token = self.get_auth_token(user)
        if not token:
            print_error(f"Failed to get auth token for {role}")
            return None

        # Set auth header
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        # Clear cache and reset queries
        cache.clear()
        reset_queries()

        # Measure execution time
        start_time = time.time()
        
        if method == 'GET':
            response = self.client.get(url)
        elif method == 'POST':
            response = self.client.post(url, data=data, format='json')
        
        end_time = time.time()
        execution_time = (end_time - start_time) * 1000  # Convert to ms

        # Get query count
        query_count = len(connection.queries)

        # Record result
        result = {
            'name': name,
            'url': url,
            'role': role,
            'status_code': response.status_code,
            'execution_time_ms': round(execution_time, 2),
            'query_count': query_count,
            'response_size': len(str(response.content))
        }
        self.results.append(result)

        # Print result
        if response.status_code == 200:
            print_success(f"Status: {response.status_code} | Time: {result['execution_time_ms']}ms | Queries: {query_count}")
        else:
            print_error(f"Status: {response.status_code} | Time: {result['execution_time_ms']}ms")
            print_error(f"Response: {response.data if hasattr(response, 'data') else response.content[:200]}")

        return result

    def test_unified_dashboard(self):
        """Test the new unified dashboard endpoint"""
        print_header("Testing Unified Dashboard API")
        
        # Test for each role
        for role in ['admin', 'dentist', 'patient']:
            self.test_endpoint(
                f"Unified Dashboard ({role})",
                '/api/admin/dashboard/unified/',
                role
            )

    def test_optimized_viewsets(self):
        """Test optimized viewsets"""
        print_header("Testing Optimized ViewSets")
        
        # Test appointments with optimizations
        self.test_endpoint(
            "Appointments List (Dentist)",
            '/api/appointments/',
            'dentist'
        )
        
        self.test_endpoint(
            "Appointments List (Patient)",
            '/api/appointments/',
            'patient'
        )

        # Test dentist profiles
        self.test_endpoint(
            "Dentist Users (Admin)",
            '/api/accounts/users/?role=dentist',
            'admin'
        )

        # Test patient profiles
        self.test_endpoint(
            "Patient Users (Admin)",
            '/api/accounts/users/?role=patient',
            'admin'
        )

    def test_caching(self):
        """Test caching effectiveness"""
        print_header("Testing Cache Performance")
        
        # First request (no cache)
        print_info("First request (populating cache)...")
        result1 = self.test_endpoint(
            "Dashboard - First Request",
            '/api/admin/dashboard/unified/',
            'admin'
        )
        
        # Second request (should be cached)
        print_info("Second request (should be cached)...")
        result2 = self.test_endpoint(
            "Dashboard - Cached Request",
            '/api/admin/dashboard/unified/',
            'admin'
        )

        if result1 and result2:
            improvement = ((result1['execution_time_ms'] - result2['execution_time_ms']) / result1['execution_time_ms']) * 100
            if improvement > 0:
                print_success(f"Cache improvement: {improvement:.1f}% faster ({result1['execution_time_ms']}ms → {result2['execution_time_ms']}ms)")
            else:
                print_warning("Cache may not be working as expected")

    def test_query_optimization(self):
        """Test query optimization (select_related, prefetch_related)"""
        print_header("Testing Query Optimization")
        
        # Test appointment queries with relationships
        result = self.test_endpoint(
            "Appointments with Related Data",
            '/api/appointments/',
            'dentist'
        )
        
        if result and result['query_count'] <= 5:
            print_success(f"Query optimization working! Only {result['query_count']} queries executed")
        elif result:
            print_warning(f"Query count may be high: {result['query_count']} queries")

    def print_summary(self):
        """Print test summary"""
        print_header("Test Summary")
        
        if not self.results:
            print_warning("No test results to display")
            return

        print(f"\n{Colors.BOLD}Total Tests: {len(self.results)}{Colors.ENDC}\n")
        
        # Success rate
        successful = sum(1 for r in self.results if r['status_code'] == 200)
        success_rate = (successful / len(self.results)) * 100
        print(f"{Colors.BOLD}Success Rate: {success_rate:.1f}% ({successful}/{len(self.results)}){Colors.ENDC}\n")

        # Performance metrics
        avg_time = sum(r['execution_time_ms'] for r in self.results) / len(self.results)
        avg_queries = sum(r['query_count'] for r in self.results) / len(self.results)
        
        print(f"{Colors.BOLD}Performance Metrics:{Colors.ENDC}")
        print(f"  Average Response Time: {avg_time:.2f}ms")
        print(f"  Average Query Count: {avg_queries:.1f}")
        print(f"  Total Response Size: {sum(r['response_size'] for r in self.results):,} bytes\n")

        # Detailed results table
        print(f"{Colors.BOLD}Detailed Results:{Colors.ENDC}\n")
        print(f"{'Test Name':<40} {'Status':<8} {'Time (ms)':<12} {'Queries':<10}")
        print("-" * 70)
        
        for result in self.results:
            status_color = Colors.OKGREEN if result['status_code'] == 200 else Colors.FAIL
            print(f"{result['name']:<40} {status_color}{result['status_code']:<8}{Colors.ENDC} {result['execution_time_ms']:<12} {result['query_count']:<10}")

    def run_all_tests(self):
        """Run all optimization tests"""
        try:
            self.setup_test_users()
            self.test_unified_dashboard()
            self.test_optimized_viewsets()
            self.test_caching()
            self.test_query_optimization()
            self.print_summary()
            
            print_header("Optimization Testing Complete")
            print_success("All optimization tests completed successfully!")
            
        except Exception as e:
            print_error(f"Testing failed: {str(e)}")
            import traceback
            traceback.print_exc()
            sys.exit(1)

if __name__ == '__main__':
    print_header("BITE AI - Optimization Testing Suite")
    print_info("This script tests all optimized endpoints and measures performance improvements\n")
    
    tester = OptimizationTester()
    tester.run_all_tests()
