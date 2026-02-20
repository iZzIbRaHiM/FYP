"""
ViT Service Client
Client for communicating with the ViT dental disease classification service
"""
import logging
import httpx
from typing import Optional, Dict, Any, BinaryIO
from django.conf import settings
import asyncio

logger = logging.getLogger(__name__)

# ViT Service Configuration
VIT_SERVICE_URL = getattr(settings, 'VIT_SERVICE_URL', 'http://localhost:8001')
VIT_SERVICE_TIMEOUT = 60.0  # seconds


class ViTServiceClient:
    """Client for ViT classification service"""
    
    def __init__(self, base_url: str = VIT_SERVICE_URL):
        self.base_url = base_url.rstrip('/')
        self.timeout = VIT_SERVICE_TIMEOUT
        
    async def health_check(self) -> Dict[str, Any]:
        """Check if ViT service is healthy"""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/health")
                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"ViT service health check failed: {e}")
            return {"status": "unhealthy", "error": str(e)}
    
    async def get_classes(self) -> Dict[str, Any]:
        """Get list of disease classes"""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/classes")
                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"Failed to get classes: {e}")
            raise
    
    async def predict(
        self,
        image_file: BinaryIO,
        filename: str,
        confidence_threshold: float = 0.3
    ) -> Dict[str, Any]:
        """
        Send image to ViT service for disease classification
        
        Args:
            image_file: Image file object
            filename: Original filename
            confidence_threshold: Minimum confidence threshold
            
        Returns:
            Dict with prediction results
        """
        try:
            # MIME type from filename extension
            mime = 'image/jpeg'
            if filename:
                ext = (filename.rsplit('.', 1)[-1] or '').lower()
                mime = {
                    'png': 'image/png',
                    'gif': 'image/gif',
                    'bmp': 'image/bmp',
                    'tiff': 'image/tiff',
                    'tif': 'image/tiff',
                    'dcm': 'application/dicom',
                }.get(ext, 'image/jpeg')
            files = {
                'file': (filename, image_file, mime)
            }
            
            params = {
                'confidence_threshold': confidence_threshold
            }
            
            logger.info(f"Sending image to ViT service: {filename}")
            
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/predict",
                    files=files,
                    params=params
                )
                response.raise_for_status()
                result = response.json()
                
            logger.info(
                f"ViT prediction received: {result.get('primary_diagnosis')} "
                f"({result.get('confidence_score', 0):.3f})"
            )
            
            return result
            
        except httpx.TimeoutException:
            logger.error(f"ViT service timeout for {filename}")
            raise Exception("ViT service timeout - image processing took too long")
        except httpx.HTTPStatusError as e:
            logger.error(f"ViT service HTTP error: {e.response.status_code}")
            raise Exception(f"ViT service error: {e.response.text}")
        except Exception as e:
            logger.error(f"ViT prediction failed: {e}", exc_info=True)
            raise Exception(f"ViT prediction failed: {str(e)}")
    
    def predict_sync(
        self,
        image_file: BinaryIO,
        filename: str,
        confidence_threshold: float = 0.3
    ) -> Dict[str, Any]:
        """
        Synchronous wrapper for predict method. Safe to call from sync code (e.g. Celery).
        """
        try:
            try:
                loop = asyncio.get_running_loop()
            except RuntimeError:
                loop = None
            if loop is not None:
                # Already inside an async event loop; run in a thread to avoid nested loop
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                    future = executor.submit(
                        asyncio.run,
                        self.predict(image_file, filename, confidence_threshold),
                    )
                    return future.result(timeout=self.timeout + 10)
            return asyncio.run(
                self.predict(image_file, filename, confidence_threshold)
            )
        except Exception as e:
            logger.error(f"Sync prediction failed: {e}")
            raise


# Singleton instance
_vit_client: Optional[ViTServiceClient] = None


def get_vit_client() -> ViTServiceClient:
    """Get singleton ViT service client"""
    global _vit_client
    if _vit_client is None:
        _vit_client = ViTServiceClient()
    return _vit_client
