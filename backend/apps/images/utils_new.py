"""
Image processing and quality validation utilities.

NOTE: Advanced image processing temporarily disabled.
Basic functionality provided for image uploads.
Will be re-enabled with ML model integration and opencv-python installation.
"""
from PIL import Image
import io
import logging
from rest_framework.exceptions import ValidationError

logger = logging.getLogger(__name__)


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
        Perform basic image quality checks.
        
        Returns:
            dict: {
                'quality_score': float (0-1),
                'is_acceptable': bool,
                'issues': list of strings,
                'metadata': dict with metrics
            }
        """
        try:
            # Convert to PIL Image
            image_file.seek(0)
            pil_image = Image.open(image_file)
            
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
            
            # Reset file pointer
            image_file.seek(0)
            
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
            image_file.seek(0)
            img = Image.open(image_file)
            
            # Convert to RGB if necessary
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Resize to target size
            img = img.resize(target_size, Image.Resampling.LANCZOS)
            
            # Note: Advanced preprocessing (contrast enhancement, denoising) 
            # will be enabled with opencv-python and ML models
            
            image_file.seek(0)
            return img
        
        except Exception as e:
            logger.error(f"Error preprocessing image: {str(e)}", exc_info=True)
            raise ValidationError(f"Failed to preprocess image: {str(e)}")
    
    @staticmethod
    def create_thumbnail(image_file, size=(200, 200)):
        """Create thumbnail for preview"""
        try:
            image_file.seek(0)
            img = Image.open(image_file)
            img.thumbnail(size, Image.Resampling.LANCZOS)
            
            # Save to bytes
            thumb_io = io.BytesIO()
            img.save(thumb_io, format='JPEG', quality=85)
            thumb_io.seek(0)
            
            image_file.seek(0)
            return thumb_io
        
        except Exception as e:
            logger.error(f"Error creating thumbnail: {str(e)}")
            raise ValidationError(f"Failed to create thumbnail: {str(e)}")
