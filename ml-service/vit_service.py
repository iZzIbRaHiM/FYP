import os
import io
import time
import uuid
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from PIL import Image
import numpy as np
import torch
from transformers import ViTImageProcessor, ViTForImageClassification
from peft import PeftModel
import json
import uvicorn


# Configuration: prefer ML_Models ViT (ONNX); fallback to legacy PyTorch+LoRA
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)  # Main FYP (or / in Docker when /app is ml-service)
ML_MODELS_VIT = os.path.join(PROJECT_ROOT, "ML_Models", "dental_vit_ONNX_FOR_WEB")
LEGACY_MODEL_DIR = os.path.join(BASE_DIR, "DentalAI_ViT_Model")
# Optional legacy path (e.g. Docker: VIT_LEGACY_MODEL_DIR=/ml_models/dental_vit_legacy)
VIT_LEGACY_MODEL_DIR = os.environ.get("VIT_LEGACY_MODEL_DIR", "").strip()
# VIT_MODEL_DIR from env (Docker: /ml_models/dental_vit_ONNX_FOR_WEB); else prefer ML_Models path
_env_model = os.environ.get("VIT_MODEL_DIR", "").strip()
if _env_model and os.path.isdir(_env_model):
    MODEL_DIR = _env_model
elif os.path.isdir(ML_MODELS_VIT) and os.path.isfile(os.path.join(ML_MODELS_VIT, "dental_vit.onnx")):
    MODEL_DIR = ML_MODELS_VIT
else:
    MODEL_DIR = LEGACY_MODEL_DIR
MODEL_VERSION = "1.0.0"
USE_ONNX = None  # Set in _load_model when ONNX path is used

VIT_SERVICE_HOST = os.getenv("VIT_SERVICE_HOST", "0.0.0.0")
VIT_SERVICE_PORT = int(os.getenv("VIT_SERVICE_PORT", "8001"))
DEVICE = os.getenv("DEVICE", "cpu")
DEFAULT_CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.3"))

# Logging setup
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================================================
# Pydantic Models
# ============================================================================

class DiseaseDetection(BaseModel):
    """Single disease detection result"""
    disease_name: str = Field(..., description="Name of the detected disease")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score")
    severity: str = Field(..., description="Severity level")
    description: str = Field(..., description="Brief description")

class PredictionResponse(BaseModel):
    """Response from ViT inference"""
    job_id: str = Field(..., description="Unique job identifier")
    status: str = Field("success", description="Processing status")
    timestamp: str = Field(..., description="ISO timestamp")
    
    # Primary diagnosis
    primary_diagnosis: str = Field(..., description="Most likely disease")
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Primary confidence")
    severity: str = Field(..., description="Severity assessment")
    
    # All detections
    detections: List[DiseaseDetection] = Field(..., description="All disease detections")
    
    # Additional info
    model_info: Dict[str, str] = Field(default_factory=dict)
    processing_time_ms: float = Field(..., description="Processing time")
    image_metadata: Dict[str, Any] = Field(default_factory=dict)

class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    service: str
    version: str
    model_loaded: bool
    classes: List[str]

class ErrorResponse(BaseModel):
    """Error response"""
    error: str
    detail: str
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ============================================================================
# ViT Model Handler
# ============================================================================

class ViTDentalClassifier:
    """Handler for ViT dental disease classification (ML_Models ONNX or legacy PyTorch+LoRA)."""

    def __init__(self, model_dir: str = str(MODEL_DIR), device: str = DEVICE):
        self.model_dir = model_dir
        self.device = torch.device(device if torch.cuda.is_available() or device == "cpu" else "cpu")
        self.classes: List[str] = []
        self.processor = None
        self.model = None
        self._use_onnx = False
        self._onnx_session = None
        self._load_model()

    def _load_model(self) -> None:
        if not os.path.isdir(self.model_dir):
            raise RuntimeError(f"Model directory not found: {self.model_dir}")

        onnx_path = os.path.join(self.model_dir, "dental_vit.onnx")
        model_config_path = os.path.join(self.model_dir, "model_config.json")

        # New ML_Models ViT (ONNX)
        if os.path.isfile(onnx_path) and os.path.isfile(model_config_path):
            try:
                import onnxruntime as ort
            except ImportError:
                logger.warning("onnxruntime not installed; falling back to legacy PyTorch model if available")
                self.model_dir = LEGACY_MODEL_DIR
                if not os.path.isdir(self.model_dir):
                    raise RuntimeError("ONNX model requires: pip install onnxruntime (or provide legacy model at %s)" % LEGACY_MODEL_DIR)
                return self._load_model()  # retry with legacy
            self._use_onnx = True
            with open(model_config_path, "r", encoding="utf-8") as f:
                cfg = json.load(f)
            self.classes = cfg.get("class_names", [])
            if not self.classes:
                raise RuntimeError("model_config.json must contain 'class_names'")
            try:
                self._onnx_session = ort.InferenceSession(
                    onnx_path,
                    providers=["CUDAExecutionProvider", "CPUExecutionProvider"]
                    if "cuda" in str(self.device).lower() else ["CPUExecutionProvider"],
                )
            except Exception as ort_err:
                logger.error(f"ONNX model load failed ({ort_err}); falling back to legacy PyTorch model")
                # Try VIT_LEGACY_MODEL_DIR (Docker), then LEGACY_MODEL_DIR (/app/DentalAI_ViT_Model), then /ml_models/dental_vit_legacy
                for fallback in (VIT_LEGACY_MODEL_DIR, LEGACY_MODEL_DIR, "/ml_models/dental_vit_legacy"):
                    if fallback and os.path.isdir(fallback) and os.path.isfile(os.path.join(fallback, "classes.json")):
                        self.model_dir = fallback
                        logger.info(f"Using legacy model at {fallback}")
                        return self._load_model()
                raise RuntimeError(
                    f"ONNX load failed (file may be corrupted—try re-exporting dental_vit.onnx) and no legacy model found. "
                    f"Set VIT_LEGACY_MODEL_DIR to a path with classes.json + LoRA adapter, or add DentalAI_ViT_Model to ml-service."
                ) from ort_err
            # Preprocessor config for 224x224 and normalization
            preproc_path = os.path.join(self.model_dir, "preprocessor_config.json")
            if os.path.isfile(preproc_path):
                with open(preproc_path, "r", encoding="utf-8") as f:
                    self._preproc_config = json.load(f)
            else:
                self._preproc_config = {"image_mean": [0.5, 0.5, 0.5], "image_std": [0.5, 0.5, 0.5], "size": {"height": 224, "width": 224}}
            logger.info(f"✓ Loaded ViT from ML_Models (ONNX): {self.model_dir}, classes={self.classes}")
            return

        # Legacy: classes.json + PyTorch + LoRA
        classes_path = os.path.join(self.model_dir, "classes.json")
        if not os.path.isfile(classes_path):
            raise RuntimeError(f"classes.json not found in {self.model_dir}")
        with open(classes_path, "r", encoding="utf-8") as f:
            self.classes = json.load(f)
        self.processor = ViTImageProcessor.from_pretrained(self.model_dir)
        print("Loading base model: google/vit-base-patch16-224...")
        base_model = ViTForImageClassification.from_pretrained(
            "google/vit-base-patch16-224",
            num_labels=len(self.classes),
            ignore_mismatched_sizes=True,
        )
        print(f"Loading LoRA adapter from: {self.model_dir}...")
        self.model = PeftModel.from_pretrained(base_model, self.model_dir)
        self.model.eval().to(self.device)
        print(f"✓ Model loaded successfully on {self.device}")

    def _severity_from_conf(self, confidence: float) -> str:
        if confidence >= 0.85:
            return "SEVERE"
        if confidence >= 0.65:
            return "MODERATE"
        if confidence >= 0.4:
            return "MILD"
        return "NORMAL"

    def _describe_disease(self, disease_name: str) -> str:
        # Support both "Mouth_Ulcer" (ML_Models) and "Mouth Ulcer" (legacy)
        key = disease_name.replace("_", " ")
        descriptions = {
            "Caries": "Tooth decay or cavities that may require restoration.",
            "Gingivitis": "Inflammation of the gums, often due to plaque.",
            "Hypodontia": "Congenital absence of one or more teeth.",
            "Mouth Ulcer": "Localized ulceration of the oral mucosa.",
            "Tooth Discoloration": "Change in tooth color due to intrinsic or extrinsic factors.",
            "Calculus": "Hardened plaque (tartar) on teeth.",
            "Cavity": "Decay or hole in the tooth structure.",
            "Healthy": "No significant pathology detected.",
        }
        return descriptions.get(disease_name, descriptions.get(key, "AI-detected dental condition."))

    def _preprocess_onnx(self, image: Image.Image) -> np.ndarray:
        """Return (1, 3, 224, 224) float32 for ONNX input."""
        img = image.convert("RGB").resize((224, 224))
        arr = np.array(img, dtype=np.float32) / 255.0
        mean = np.array(self._preproc_config.get("image_mean", [0.5, 0.5, 0.5]), dtype=np.float32)
        std = np.array(self._preproc_config.get("image_std", [0.5, 0.5, 0.5]), dtype=np.float32)
        arr = (arr - mean) / std
        arr = arr.transpose(2, 0, 1)[np.newaxis, ...]  # (1, 3, 224, 224)
        return arr.astype(np.float32)

    def _predict_single(self, image: Image.Image, filename: str, confidence_threshold: float) -> Dict[str, Any]:
        image = image.convert("RGB")
        if self._use_onnx and self._onnx_session is not None:
            inp = self._preprocess_onnx(image)
            input_name = self._onnx_session.get_inputs()[0].name
            logits = self._onnx_session.run(None, {input_name: inp})[0][0]
            probs = torch.softmax(torch.tensor(logits, dtype=torch.float32), dim=-1)
            probs = probs.numpy()
            scores = list(probs)
            indices = list(range(len(scores)))
            sorted_pairs = sorted(zip(scores, indices), key=lambda x: -x[0])
            scores = [p[0] for p in sorted_pairs[: min(5, len(self.classes))]]
            indices = [p[1] for p in sorted_pairs[: min(5, len(self.classes))]]
        else:
            inputs = self.processor(images=image, return_tensors="pt")
            inputs = {k: v.to(self.device) for k, v in inputs.items()}
            with torch.no_grad():
                outputs = self.model(**inputs)
                logits = outputs.logits[0]
                probs = torch.softmax(logits, dim=-1)
            topk = torch.topk(probs, k=min(5, len(self.classes)))
            scores = topk.values.cpu().tolist()
            indices = topk.indices.cpu().tolist()

        detections: List[Dict[str, Any]] = []
        for score, idx in zip(scores, indices):
            if score < confidence_threshold:
                continue
            disease_name = self.classes[idx] if idx < len(self.classes) else "Unknown"
            severity = self._severity_from_conf(score)
            detections.append({
                "disease_name": disease_name,
                "confidence": float(score),
                "severity": severity,
                "description": self._describe_disease(disease_name),
            })

        if detections:
            primary = detections[0]
        else:
            primary = {
                "disease_name": "No significant findings",
                "confidence": 1.0 - confidence_threshold,
                "severity": "NORMAL",
                "description": "No high-confidence dental pathology detected.",
            }
            detections.append(primary)

        primary_diagnosis = primary["disease_name"]
        confidence_score = float(primary["confidence"])
        severity = primary["severity"]

        return {
            "primary_diagnosis": primary_diagnosis,
            "confidence_score": confidence_score,
            "severity": severity,
            "detections": detections,
            "image_metadata": {
                "filename": filename,
                "width": image.width,
                "height": image.height,
                "format": image.format or "RGB",
            },
        }

    async def predict(self, image_data: bytes, filename: str, confidence_threshold: float) -> Dict[str, Any]:
        start = time.time()
        image = Image.open(io.BytesIO(image_data))

        core = self._predict_single(image, filename, confidence_threshold)

        elapsed_ms = (time.time() - start) * 1000.0

        job_id = f"vit_{time.strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"

        response: Dict[str, Any] = {
            "job_id": job_id,
            "status": "success",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "primary_diagnosis": core["primary_diagnosis"],
            "confidence_score": core["confidence_score"],
            "severity": core["severity"],
            "detections": core["detections"],
            "model_info": {
                "name": "ViT-Dental-Disease-Classifier",
                "version": "1.0.0",
                "architecture": "ViT-Base-Patch16-224-LoRA",
                "base_model": "google/vit-base-patch16-224",
            },
            "processing_time_ms": elapsed_ms,
            "image_metadata": core["image_metadata"],
        }
        return response

# ============================================================================
# FastAPI Application
# ============================================================================

# Global model instance
vit_classifier: Optional[ViTDentalClassifier] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize model on startup; cleanup on shutdown."""
    global vit_classifier
    logger.info("=" * 80)
    logger.info("Starting ViT Dental Disease Classification Service")
    logger.info("=" * 80)
    try:
        vit_classifier = ViTDentalClassifier()
        logger.info("Service ready to accept requests")
    except Exception as e:
        logger.error(f"Failed to start service: {e}")
        raise
    yield
    logger.info("Shutting down ViT Dental Disease Classification Service")


app = FastAPI(
    title="ViT Dental Disease Classification Service",
    description="Vision Transformer based dental disease detection and classification",
    version=MODEL_VERSION,
    lifespan=lifespan,
)

# Basic CORS for local dev and Docker
origins = [
    "*",  # Restrict in production
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint"""
    return {
        "service": "ViT Dental Disease Classification",
        "version": MODEL_VERSION,
        "status": "running",
        "docs": "/docs"
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    ok = (
        vit_classifier is not None
        and (vit_classifier.model is not None or getattr(vit_classifier, "_onnx_session", None) is not None)
    )
    return {
        "status": "healthy" if ok else "unhealthy",
        "service": "vit-dental-classifier",
        "version": MODEL_VERSION,
        "model_loaded": ok,
        "classes": getattr(vit_classifier, "classes", []),
    }

@app.get("/classes")
async def get_classes():
    """Get list of detectable disease classes"""
    if vit_classifier is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    return {"classes": vit_classifier.classes}

@app.post("/predict", response_model=PredictionResponse)
async def predict_disease(
    file: UploadFile = File(...),
    confidence_threshold: float = Query(DEFAULT_CONFIDENCE_THRESHOLD, ge=0.0, le=1.0),
) -> PredictionResponse:
    if vit_classifier is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image data")

    result = await vit_classifier.predict(
        image_data=image_bytes,
        filename=file.filename,
        confidence_threshold=confidence_threshold,
    )

    return PredictionResponse(**result)

@app.post("/batch-predict")
async def batch_predict(
    files: List[UploadFile] = File(...),
    confidence_threshold: float = Query(DEFAULT_CONFIDENCE_THRESHOLD, ge=0.0, le=1.0),
) -> Dict[str, Any]:
    if vit_classifier is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 files allowed")

    results: List[Dict[str, Any]] = []
    for f in files:
        image_bytes = await f.read()
        if not image_bytes:
            continue
        result = await vit_classifier.predict(
            image_data=image_bytes,
            filename=f.filename,
            confidence_threshold=confidence_threshold,
        )
        results.append(result)

    return {
        "status": "success",
        "count": len(results),
        "results": results,
    }

# ============================================================================
# Main Entry Point
# ============================================================================

if __name__ == "__main__":
    uvicorn.run(
        "vit_service:app",
        host=VIT_SERVICE_HOST,
        port=VIT_SERVICE_PORT,
        reload=False,
        log_level="info"
    )
