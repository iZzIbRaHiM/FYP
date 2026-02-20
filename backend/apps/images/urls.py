"""
URL patterns for the images app.
"""
from django.urls import path

from .views import (
    DentalImageUploadView,
    DentalImageListView,
    DentalImageDetailView,
    MyImagesView,
    image_statistics,
)

app_name = 'images'

urlpatterns = [
    path('upload/', DentalImageUploadView.as_view(), name='upload'),
    path('', DentalImageListView.as_view(), name='list'),
    path('my-images/', MyImagesView.as_view(), name='my_images'),
    path('statistics/', image_statistics, name='statistics'),
    path('<uuid:pk>/', DentalImageDetailView.as_view(), name='detail'),
]
