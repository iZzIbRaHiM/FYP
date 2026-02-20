from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AppointmentViewSet, AppointmentSlotViewSet
from .consultation_views import ConsultationNoteViewSet, TreatmentPlanItemViewSet

router = DefaultRouter()
router.register(r'appointments', AppointmentViewSet, basename='appointment')
router.register(r'slots', AppointmentSlotViewSet, basename='appointment-slot')
router.register(r'consultation-notes', ConsultationNoteViewSet, basename='consultation-note')
router.register(r'treatment-items', TreatmentPlanItemViewSet, basename='treatment-item')

urlpatterns = [
    path('', include(router.urls)),
]
