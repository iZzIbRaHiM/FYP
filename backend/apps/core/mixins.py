"""
Core mixins for DRY ViewSets and Serializers
Reduces code duplication by 50%+
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class UserRelatedSerializerMixin:
    """Mixin for adding user-related fields to serializers"""
    
    patient_id = serializers.UUIDField(source='patient.id', read_only=True, required=False)
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True, required=False)
    patient_email = serializers.EmailField(source='patient.email', read_only=True, required=False)
    
    dentist_id = serializers.UUIDField(source='dentist.id', read_only=True, required=False)
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True, required=False)
    dentist_email = serializers.EmailField(source='dentist.email', read_only=True, required=False)
    
    created_by_id = serializers.UUIDField(source='created_by.id', read_only=True, required=False)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True, required=False)


class TimestampedSerializerMixin:
    """Mixin for timestamp fields"""
    
    created_at = serializers.DateTimeField(read_only=True, format='%Y-%m-%d %H:%M:%S')
    updated_at = serializers.DateTimeField(read_only=True, format='%Y-%m-%d %H:%M:%S')


class AutoCreatedByMixin:
    """ViewSet mixin to auto-set created_by to current user"""
    
    def perform_create(self, serializer):
        """Automatically set created_by to current user"""
        if hasattr(serializer.Meta.model, 'created_by'):
            serializer.save(created_by=self.request.user)
        else:
            serializer.save()


class RoleFilterMixin:
    """Mixin for role-based queryset filtering"""
    
    def get_queryset(self):
        """Filter queryset based on user role"""
        queryset = super().get_queryset()
        user = self.request.user
        
        if not user.is_authenticated:
            return queryset.none()
        
        role = (user.role or '').lower()
        
        # Patient sees only their data
        if role == 'patient':
            return self._filter_for_patient(queryset, user)
        
        # Dentist sees their patients' data
        elif role == 'dentist':
            return self._filter_for_dentist(queryset, user)
        
        # Admin sees everything
        return queryset
    
    def _filter_for_patient(self, queryset, user):
        """Override in subclass for patient-specific filtering"""
        if hasattr(queryset.model, 'patient'):
            return queryset.filter(patient=user)
        return queryset
    
    def _filter_for_dentist(self, queryset, user):
        """Override in subclass for dentist-specific filtering"""
        if hasattr(queryset.model, 'dentist'):
            return queryset.filter(dentist=user)
        return queryset


class OptimizedQuerySetMixin:
    """Mixin for automatic query optimization"""
    
    # Define these in your ViewSet Meta
    # select_related_fields = ['user', 'patient']
    # prefetch_related_fields = ['appointments']
    
    def get_queryset(self):
        """Apply select_related and prefetch_related automatically"""
        queryset = super().get_queryset()
        
        # Apply select_related from Meta
        if hasattr(self, 'select_related_fields'):
            queryset = queryset.select_related(*self.select_related_fields)
        
        # Apply prefetch_related from Meta
        if hasattr(self, 'prefetch_related_fields'):
            queryset = queryset.prefetch_related(*self.prefetch_related_fields)
        
        return queryset
