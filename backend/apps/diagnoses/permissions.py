"""
Permissions for the diagnoses app.
"""
from rest_framework import permissions
from rest_framework.request import Request
from rest_framework.views import APIView
from typing import Any


class CanViewDiagnosis(permissions.BasePermission):
    """
    Custom permission to allow:
    - Patients to view their own diagnoses
    - Dentists to view diagnoses for images they uploaded or their patients' diagnoses
    - Admins to view all diagnoses
    """
    
    def has_object_permission(self, request: Request, view: APIView, obj: Any) -> bool:
        """Check if user has permission to view this diagnosis."""
        user = request.user
        
        role = (getattr(user, 'role', '') or '').upper()
        # Admins have full access
        if role == 'ADMIN':
            return True
        
        # Patients can only view their own diagnoses
        if role == 'PATIENT':
            return obj.image.patient == user
        
        # Dentists can view diagnoses for images they uploaded or their patients' diagnoses
        if role == 'DENTIST':
            patient = obj.image.patient
            assigned = getattr(patient.profile, 'assigned_dentist', None) if patient and getattr(patient, 'profile', None) else None
            return obj.image.uploader == user or assigned == user
        
        return False


class CanReviewDiagnosis(permissions.BasePermission):
    """
    Custom permission to allow only dentists and admins to review diagnoses.
    """
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        """Check if user can review diagnoses."""
        role = (getattr(request.user, 'role', '') or '').upper()
        return role in ['DENTIST', 'ADMIN']

    def has_object_permission(self, request: Request, view: APIView, obj: Any) -> bool:
        """Check if user has permission to review this diagnosis."""
        user = request.user
        role = (getattr(user, 'role', '') or '').upper()

        # Admins can review all diagnoses
        if role == 'ADMIN':
            return True

        # Dentists can review diagnoses for images they uploaded or their patients' diagnoses
        if role == 'DENTIST':
            patient = obj.image.patient
            assigned = getattr(patient.profile, 'assigned_dentist', None) if patient and getattr(patient, 'profile', None) else None
            return obj.image.uploader == user or assigned == user
        
        return False
