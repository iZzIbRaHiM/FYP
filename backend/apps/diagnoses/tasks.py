"""
Celery tasks for diagnosis processing and ML-service integration.
"""
import io
import logging
import requests
import asyncio
from celery import shared_task
from django.conf import settings
from django.core.files.base import ContentFile
from django.utils import timezone

from apps.images.models import DentalImage
from .models import Diagnosis, DiagnosisCondition
from .vit_client import get_vit_client

logger = logging.getLogger(__name__)


def _normalize_detections(detections):
    """Return list of detection dicts with required keys; skip invalid entries."""
    if not isinstance(detections, list):
        return []
    out = []
    for det in detections:
        if not isinstance(det, dict):
            continue
        name = det.get('disease_name') or det.get('disease')
        conf = det.get('confidence')
        sev = det.get('severity')
        if name is None or conf is None:
            continue
        if sev is None:
            sev = 'MODERATE'
        try:
            conf = float(conf)
        except (TypeError, ValueError):
            continue
        out.append({
            'disease_name': str(name),
            'confidence': conf,
            'severity': str(sev),
            'description': det.get('description', ''),
        })
    return out


def run_diagnosis_for_image(image_id: str):
    """
    Run ViT diagnosis for an image (in-process). Used by Celery task and sync fallback.
    """
    image = DentalImage.objects.get(id=image_id)
    if not image.file:
        logger.error(f"Image {image_id} has no file")
        return

    logger.info(f"Processing diagnosis for image {image_id} with ViT service")

    # Create thumbnail if missing (deferred from upload for faster response)
    if not image.thumbnail:
        try:
            from apps.images.utils import ImagePreprocessor
            from django.core.files.base import ContentFile
            f_thumb = image.file.open('rb')
            try:
                thumb_io = ImagePreprocessor.create_thumbnail(f_thumb)
                if thumb_io:
                    image.thumbnail.save(
                        f"thumb_{image.id}.jpg",
                        ContentFile(thumb_io.read()),
                        save=True
                    )
            finally:
                f_thumb.close()
        except Exception as e:
            logger.warning(f"Thumbnail creation failed for image {image_id}: {e}")

    f = image.file.open('rb')
    try:
        vit_client = get_vit_client()
        result = vit_client.predict_sync(
            image_file=f,
            filename=image.filename,
            confidence_threshold=0.3
        )
    finally:
        try:
            f.close()
        except Exception:
            pass

    primary_diagnosis = result.get('primary_diagnosis', 'Unknown')
    confidence_score = float(result.get('confidence_score', 0.0))
    severity = result.get('severity') or 'MODERATE'
    detections = _normalize_detections(result.get('detections', []))
    model_info = result.get('model_info') or {}
    processing_time_ms = float(result.get('processing_time_ms', 0))

    findings_parts = [f"AI-detected condition: {primary_diagnosis}"]
    for det in detections:
        findings_parts.append(
            f"- {det['disease_name']}: {det['confidence']:.1%} confidence ({det['severity']})"
        )
        if det.get('description'):
            findings_parts.append(f"  {det['description']}")
    findings_text = "\n".join(findings_parts)

    if severity == 'SEVERE':
        recommendations = (
            "URGENT: This condition appears severe and requires immediate dental attention. "
            "Please schedule an appointment with a dentist as soon as possible for thorough examination and treatment planning."
        )
    elif severity == 'MODERATE':
        recommendations = (
            "This condition requires dental attention. Please schedule an appointment with your dentist "
            "for proper evaluation and treatment. Early intervention can prevent progression."
        )
    elif severity == 'MILD':
        recommendations = (
            "Mild condition detected. Schedule a routine dental checkup to monitor this condition. "
            "Maintain good oral hygiene and follow preventive care recommendations."
        )
    else:
        recommendations = (
            "No significant dental issues detected. Continue regular dental checkups and maintain good oral hygiene. "
            "If you experience any symptoms, consult your dentist."
        )

    secondary_diagnoses = [
        det['disease_name']
        for det in detections[1:5]
        if det['confidence'] >= 0.2
    ]

    detected_conditions_list = [
        {'disease': det['disease_name'], 'confidence': det['confidence'], 'severity': det['severity']}
        for det in detections
    ]

    diagnosis = Diagnosis.objects.create(
        image=image,
        model_version=model_info.get('version', '1.0.0'),
        model_name=model_info.get('name', 'ViT-Dental-Disease-Classifier'),
        inference_latency_ms=int(processing_time_ms),
        inference_job_id=result.get('job_id', ''),
        primary_diagnosis=primary_diagnosis,
        secondary_diagnoses=secondary_diagnoses,
        confidence_score=confidence_score,
        severity=severity,
        detected_conditions={
            'detections': detected_conditions_list,
            'model_architecture': model_info.get('architecture', 'ViT'),
            'image_metadata': result.get('image_metadata', {}),
        },
        tooth_specific_findings={},
        attention_regions=[],
        findings=findings_text,
        recommendations=recommendations,
        differential_diagnosis='',
        status='PENDING_REVIEW',
    )

    for det in detections:
        DiagnosisCondition.objects.create(
            diagnosis=diagnosis,
            condition_name=det['disease_name'],
            condition_code='',
            confidence=det['confidence'],
            severity=det['severity'],
            affected_tooth='',
            location_details={},
            description=det.get('description', ''),
        )

    image.status = 'processed'
    image.save(update_fields=['status'])

    logger.info(
        f"✓ Diagnosis created for image {image_id}: "
        f"{primary_diagnosis} ({confidence_score:.1%}, {severity})"
    )


@shared_task
def process_diagnosis(image_id: str):
    """
    Call ViT ML service to generate diagnosis for a given uploaded image (Celery task).
    """
    try:
        run_diagnosis_for_image(image_id)
    except Exception as e:
        try:
            image = DentalImage.objects.get(id=image_id)
            image.status = 'failed'
            image.save(update_fields=['status'])
        except Exception:
            pass
        logger.error(f"Failed to process diagnosis for image {image_id}: {e}", exc_info=True)
        raise
