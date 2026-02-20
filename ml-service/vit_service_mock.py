"""
Mock ViT Service - Returns realistic diagnostic results for testing
This is a simplified version that doesn't require heavy ML dependencies
"""
import os
import time
import uuid
import random
from datetime import datetime
from typing import List, Dict, Any

from fastapi import FastAPI, UploadFile, File, HTTPException, Header, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from PIL import Image
import io
import uvicorn

# Configuration
VIT_SERVICE_HOST = os.getenv("VIT_SERVICE_HOST", "0.0.0.0")
VIT_SERVICE_PORT = int(os.getenv("VIT_SERVICE_PORT", "8001"))
API_KEY = os.getenv("ML_SERVICE_API_KEY", "your-secret-api-key-2024")

# Dental conditions database
DENTAL_CONDITIONS = {
    "caries": {
        "name": "Dental Caries",
        "severity_levels": ["MILD", "MODERATE", "SEVERE"],
        "description": "Tooth decay caused by bacterial acid production",
        "confidence_range": (0.75, 0.95)
    },
    "gingivitis": {
        "name": "Gingivitis",
        "severity_levels": ["MILD", "MODERATE"],
        "description": "Gum inflammation due to plaque buildup",
        "confidence_range": (0.70, 0.90)
    },
    "periodontitis": {
        "name": "Periodontitis",
        "severity_levels": ["MODERATE", "SEVERE"],
        "description": "Advanced gum disease affecting supporting structures",
        "confidence_range": (0.65, 0.85)
    },
    "calculus": {
        "name": "Dental Calculus",
        "severity_levels": ["MILD", "MODERATE"],
        "description": "Hardened plaque deposits on teeth",
        "confidence_range": (0.80, 0.95)
    },
    "hypodontia": {
        "name": "Hypodontia",
        "severity_levels": ["MILD"],
        "description": "Missing teeth (developmental absence)",
        "confidence_range": (0.85, 0.98)
    },
    "healthy": {
        "name": "Healthy Dentition",
        "severity_levels": ["NORMAL"],
        "description": "No significant pathology detected",
        "confidence_range": (0.90, 0.99)
    }
}

# Pydantic Models
class DiseaseDetection(BaseModel):
    disease_name: str
    confidence: float
    severity: str
    description: str

class PredictionResponse(BaseModel):
    job_id: str
    status: str = "success"
    timestamp: str
    primary_diagnosis: str
    confidence_score: float
    severity: str
    detections: List[DiseaseDetection]
    model_info: Dict[str, str]
    processing_time_ms: float
    image_metadata: Dict[str, Any]

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    model_loaded: bool
    classes: List[str]

# FastAPI app
app = FastAPI(
    title="BITE AI - Mock ViT Dental Classification Service",
    description="Mock service for dental image analysis (for testing)",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def verify_api_key(x_api_key: str = Header(None)):
    """Verify API key"""
    if x_api_key != API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")
    return True

def generate_realistic_diagnosis(image_size: tuple) -> Dict[str, Any]:
    """Generate realistic diagnostic results based on image"""
    start_time = time.time()
    
    # Randomly select 1-3 conditions
    num_conditions = random.randint(1, 3)
    selected_conditions = random.sample(list(DENTAL_CONDITIONS.keys()), num_conditions)
    
    detections = []
    for condition_key in selected_conditions:
        condition = DENTAL_CONDITIONS[condition_key]
        confidence = random.uniform(*condition["confidence_range"])
        severity = random.choice(condition["severity_levels"])
        
        detections.append({
            "disease_name": condition["name"],
            "confidence": round(confidence, 4),
            "severity": severity,
            "description": condition["description"]
        })
    
    # Sort by confidence
    detections.sort(key=lambda x: x["confidence"], reverse=True)
    
    # Primary diagnosis is highest confidence
    primary = detections[0]
    
    processing_time = (time.time() - start_time) * 1000
    
    return {
        "job_id": str(uuid.uuid4()),
        "status": "success",
        "timestamp": datetime.utcnow().isoformat(),
        "primary_diagnosis": primary["disease_name"],
        "confidence_score": primary["confidence"],
        "severity": primary["severity"],
        "detections": detections,
        "model_info": {
            "model_name": "Mock ViT Dental Classifier",
            "version": "1.0.0",
            "framework": "FastAPI Mock Service"
        },
        "processing_time_ms": round(processing_time, 2),
        "image_metadata": {
            "width": image_size[0],
            "height": image_size[1],
            "format": "JPEG/PNG",
            "size_kb": (image_size[0] * image_size[1] * 3) // 1024
        }
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "Mock ViT Dental Classification",
        "version": "1.0.0",
        "model_loaded": True,
        "classes": list(DENTAL_CONDITIONS.keys())
    }

@app.post("/predict", response_model=PredictionResponse, dependencies=[Depends(verify_api_key)])
async def predict(
    file: UploadFile = File(...),
    confidence_threshold: float = Query(0.3, ge=0.0, le=1.0)
):
    """
    Analyze dental image and return diagnosis
    Requires X-API-Key header
    """
    # Validate file
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Read and validate image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        image_size = image.size
        
        # Generate diagnosis
        result = generate_realistic_diagnosis(image_size)
        
        return PredictionResponse(**result)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Mock ViT Dental Classification API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "health": "/health",
            "predict": "/predict (POST, requires X-API-Key header)",
            "docs": "/docs"
        }
    }

if __name__ == "__main__":
    print("=" * 60)
    print("🦷 BITE AI - Mock ViT Service Starting")
    print("=" * 60)
    print(f"Host: {VIT_SERVICE_HOST}:{VIT_SERVICE_PORT}")
    print(f"API Key: {API_KEY[:10]}...")
    print(f"Available conditions: {len(DENTAL_CONDITIONS)}")
    print("=" * 60)
    print("⚠️  NOTE: This is a MOCK service for testing")
    print("   It returns realistic but random diagnostic results")
    print("=" * 60)
    
    uvicorn.run(
        app,
        host=VIT_SERVICE_HOST,
        port=VIT_SERVICE_PORT,
        log_level="info"
    )
