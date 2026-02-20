"""
URL patterns for the diagnoses app.
"""
from django.urls import path

from .views import (
    DiagnosisListView,
    DiagnosisDetailView,
    DiagnosisReviewView,
    PendingDiagnosesView,
    MyDiagnosesView,
    diagnosis_statistics,
    diagnosis_conditions,
)

app_name = 'diagnoses'

urlpatterns = [
    path('', DiagnosisListView.as_view(), name='list'),
    path('pending/', PendingDiagnosesView.as_view(), name='pending'),
    path('my-diagnoses/', MyDiagnosesView.as_view(), name='my_diagnoses'),
    path('statistics/', diagnosis_statistics, name='statistics'),
    path('<int:pk>/', DiagnosisDetailView.as_view(), name='detail'),
    path('<int:pk>/review/', DiagnosisReviewView.as_view(), name='review'),
    path('<int:pk>/conditions/', diagnosis_conditions, name='conditions'),
]
