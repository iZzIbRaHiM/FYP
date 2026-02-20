"""
Medical History URL Configuration
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    MedicalHistoryViewSet,
    MedicalConditionViewSet,
    MedicationViewSet,
    AllergyViewSet,
    SurgeryViewSet
)

app_name = 'medical_history'

router = DefaultRouter()
# Expose the medical history endpoints at the base path, e.g. /medical-history/
router.register(r'', MedicalHistoryViewSet, basename='medical-history')
router.register(r'conditions', MedicalConditionViewSet, basename='condition')
router.register(r'medications', MedicationViewSet, basename='medication')
router.register(r'allergies', AllergyViewSet, basename='allergy')
router.register(r'surgeries', SurgeryViewSet, basename='surgery')

urlpatterns = [
    path('', include(router.urls)),
]
