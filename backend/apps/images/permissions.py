"""
Permissions for the images app.
"""
from rest_framework import permissions
from rest_framework.request import Request
from rest_framework.views import APIView
from typing import Any


class IsOwnerOrDentist(permissions.BasePermission):
    """
    Custom permission to allow:
    - Patients to access their own images
    - Dentists to access images they uploaded or their patients' images
    - Admins to access all images
    """
    
    def has_object_permission(self, request: Request, view: APIView, obj: Any) -> bool:
        """Check if user has permission to access this image."""
        user = request.user
        role = (getattr(user, 'role', '') or '').upper()
        
        # Admins have full access
        if role == 'ADMIN':
            return True
        
        # Patients can only access their own images
        if role == 'PATIENT':
            return obj.patient == user
        
        # Dentists can access images they uploaded or their assigned patients' images
        if role == 'DENTIST':
            try:
                assigned = getattr(obj.patient.profile, 'assigned_dentist', None) if obj.patient and getattr(obj.patient, 'profile', None) else None
                return obj.uploader == user or (obj.patient and assigned == user)
            except Exception:
                return obj.uploader == user
        
        return False
