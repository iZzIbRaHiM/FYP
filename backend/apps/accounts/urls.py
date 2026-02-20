"""
URL patterns for the accounts app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    RegisterView,
    VerifyEmailView,
    ProfileView,
    ChangePasswordView,
    LogoutView,
    UserListView,
    UserDetailView,
    current_user,
    SettingsView,
)
from .auth_views import SecureLoginView
from .dashboard_views import (
    dashboard_stats,
    user_activity,
    system_health,
    dentist_dashboard,
    patient_dashboard,
)
from .profile_views import UserProfileViewSet

# M25 - User Profile Management
router = DefaultRouter()
router.register(r'profile-management', UserProfileViewSet, basename='profile-management')

app_name = 'accounts'

urlpatterns = [
    # Authentication
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', SecureLoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    
    # Email verification
    path('verify-email/', VerifyEmailView.as_view(), name='verify_email'),
    
    # Profile management
    path('me/', current_user, name='current_user'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('settings/', SettingsView.as_view(), name='settings'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    
    # M25 - User Profile Management endpoints
    path('', include(router.urls)),
    
    # User details
    path('users/', UserListView.as_view(), name='user_list'),
    path('users/<uuid:pk>/', UserDetailView.as_view(), name='user_detail'),
    
    # Dashboard endpoints
    path('dashboard/admin/', dashboard_stats, name='admin_dashboard'),
    path('dashboard/admin/users/', user_activity, name='user_activity'),
    path('dashboard/admin/health/', system_health, name='system_health'),
    path('dashboard/dentist/', dentist_dashboard, name='dentist_dashboard'),
    path('dashboard/patient/', patient_dashboard, name='patient_dashboard'),
]
