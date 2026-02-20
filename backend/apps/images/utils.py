"""
Image processing and quality validation utilities.
Uses VLM from ML_Models for good/bad check when VLM_SERVICE_URL is set;
otherwise uses rule-based ImageQualityChecker.
"""
from PIL import Image
import io
import logging
from rest_framework.exceptions import ValidationError
from typing import Union

logger = logging.getLogger(__name__)


def _check_quality_vlm(image_file) -> dict:
    """Call VLM quality-check service (ML_Models). Returns same shape as check_quality."""
    from django.conf import settings
    import requests
    url = getattr(settings, "VLM_SERVICE_URL", "") or ""
    if not url:
        raise ValueError("VLM_SERVICE_URL not set")
    url = url.rstrip("/") + "/quality-check"
    pil_image = _ensure_pil_image(image_file)
    width, height = pil_image.size
    if hasattr(image_file, "seek"):
        image_file.seek(0)
    files = {"file": (getattr(image_file, "name", "image.jpg"), image_file, "image/jpeg")}
    try:
        r = requests.post(url, files=files, timeout=60)
        r.raise_for_status()
        data = r.json()
        return {
            "quality_score": data.get("quality_score", 0.5),
            "is_acceptable": data.get("is_acceptable", False),
            "issues": [] if data.get("is_acceptable") else [data.get("analysis", "VLM rejected image.")],
            "metadata": {
                "source": "vlm",
                "analysis": data.get("analysis", ""),
                "resolution": f"{width}x{height}",
                "width": width,
                "height": height,
                "format": pil_image.format,
                "mode": pil_image.mode,
            },
        }
    except Exception as e:
        logger.warning(f"VLM quality check failed: {e}")
        raise ValidationError(f"Image quality service error: {e}")


def _ensure_pil_image(image_input: Union[Image.Image, io.BytesIO, bytes]):
    """Return a PIL.Image from various inputs (PIL Image, file-like, or bytes)."""
    try:
        if isinstance(image_input, Image.Image):
            return image_input
        # File-like with read/seek
        if hasattr(image_input, 'read'):
            # best effort: rewind to start, but remember position
            pos = None
            if hasattr(image_input, 'tell'):
                try:
                    pos = image_input.tell()
                except Exception:
                    pos = None
            if hasattr(image_input, 'seek'):
                try:
                    image_input.seek(0)
                except Exception:
                    pass
            img = Image.open(image_input)
            # restore pointer
            if pos is not None and hasattr(image_input, 'seek'):
                try:
                    image_input.seek(pos)
                except Exception:
                    pass
            return img
        # Raw bytes
        if isinstance(image_input, (bytes, bytearray)):
            return Image.open(io.BytesIO(image_input))
    except Exception as e:
        logger.error(f"Failed to load image input: {e}", exc_info=True)
        raise ValidationError(f"Invalid image input: {e}")
    raise ValidationError("Unsupported image input type")


class ImageQualityChecker:
    """
    Basic image quality validation for dental X-rays.
    Advanced checks disabled until ML model integration.
    """
    
    MIN_RESOLUTION = 512
    MIN_QUALITY_SCORE = 0.5
    
    @staticmethod
    def check_quality(image_file):
        """
        Perform image quality checks. Uses VLM (ML_Models) when VLM_SERVICE_URL is set,
        otherwise rule-based checks.
        Returns:
            dict: {
                'quality_score': float (0-1),
                'is_acceptable': bool,
                'issues': list of strings,
                'metadata': dict with metrics
            }
        """
        try:
            from django.conf import settings
            vlm_url = getattr(settings, "VLM_SERVICE_URL", "") or ""
            if vlm_url:
                try:
                    return _check_quality_vlm(image_file)
                except Exception as vlm_err:
                    logger.warning(f"VLM quality check unavailable, falling back to rule-based: {vlm_err}")
                    # Fall through to rule-based check below
            # Rule-based path
            pil_image = _ensure_pil_image(image_file)
            
            issues = []
            scores = []
            
            # 1. Basic Resolution Check
            width, height = pil_image.size
            resolution_score = ImageQualityChecker._check_resolution(width, height, issues, scores)
            
            # 2. Format Check
            format_score = ImageQualityChecker._check_format(pil_image, issues, scores)
            
            # Calculate overall quality score (basic for now)
            quality_score = sum(scores) / len(scores) if scores else 1.0
            is_acceptable = quality_score >= ImageQualityChecker.MIN_QUALITY_SCORE
            
            result = {
                'quality_score': round(quality_score, 3),
                'is_acceptable': is_acceptable,
                'issues': issues,
                'metadata': {
                    'resolution': f"{width}x{height}",
                    'width': width,
                    'height': height,
                    'format': pil_image.format,
                    'mode': pil_image.mode,
                    'note': 'Advanced quality checks will be enabled with ML model integration'
                }
            }
            
            logger.info(f"Image quality check: score={quality_score:.2f}, acceptable={is_acceptable}")
            return result
        
        except Exception as e:
            logger.error(f"Error during image quality check: {str(e)}", exc_info=True)
            raise ValidationError(f"Failed to analyze image quality: {str(e)}")
    
    @staticmethod
    def _check_resolution(width, height, issues, scores):
        """Check if image resolution is adequate"""
        min_res = ImageQualityChecker.MIN_RESOLUTION
        
        if width < min_res or height < min_res:
            issues.append(f"Image resolution ({width}x{height}) is too low. Minimum required: {min_res}x{min_res}")
            score = min(width / min_res, height / min_res)
            scores.append(score)
            return score
        else:
            scores.append(1.0)
            return 1.0
    
    @staticmethod
    def _check_format(pil_image, issues, scores):
        """Check if image format is supported"""
        valid_formats = ['JPEG', 'JPG', 'PNG', 'BMP', 'TIFF']
        
        if pil_image.format and pil_image.format.upper() in valid_formats:
            scores.append(1.0)
            return 1.0
        else:
            issues.append(f"Image format '{pil_image.format}' may not be optimal. Recommended: JPEG, PNG")
            scores.append(0.7)
            return 0.7


class ImagePreprocessor:
    """
    Basic image preprocessing.
    Advanced preprocessing disabled until ML model integration.
    """
    
    @staticmethod
    def normalize_image(image_file, target_size=(512, 512)):
        """
        Basic image normalization.
        
        Returns:
            PIL.Image: Preprocessed image
        """
        try:
            img = _ensure_pil_image(image_file)
            
            # Convert to RGB if necessary
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Resize to target size
            img = img.resize(target_size, Image.Resampling.LANCZOS)
            
            # Note: Advanced preprocessing (contrast enhancement, denoising) 
            # will be enabled with opencv-python and ML models
            
            return img
        
        except Exception as e:
            logger.error(f"Error preprocessing image: {str(e)}", exc_info=True)
            raise ValidationError(f"Failed to preprocess image: {str(e)}")
    
    @staticmethod
    def create_thumbnail(image_file, size=(200, 200)):
        """Create thumbnail for preview"""
        try:
            img = _ensure_pil_image(image_file)
            
            # Create a copy for thumbnail to avoid modifying original
            img_copy = img.copy()
            img_copy.thumbnail(size, Image.Resampling.LANCZOS)
            
            # Convert to RGB if needed
            if img_copy.mode != 'RGB':
                img_copy = img_copy.convert('RGB')
            
            # Save to bytes
            thumb_io = io.BytesIO()
            img_copy.save(thumb_io, format='JPEG', quality=85)
            thumb_io.seek(0)
            
            return thumb_io
        
        except Exception as e:
            logger.error(f"Error creating thumbnail: {str(e)}")
            # Don't raise error - just log and return None
            return None

# Convenience wrappers expected by tests

def validate_image_quality(image_file):
    """Wrapper that returns (is_valid, issues) tuple for tests."""
    result = ImageQualityChecker.check_quality(image_file)
    return result.get('is_acceptable', False), result.get('issues', [])


def preprocess_image(image_file, target_size=(512, 512)):
    """Wrapper around ImagePreprocessor.normalize_image returning PIL.Image."""
    return ImagePreprocessor.normalize_image(image_file, target_size=target_size)
