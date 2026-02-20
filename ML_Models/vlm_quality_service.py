"""
VLM-based Good/Bad Image Check Service (ML_Models/dental_vlm_merged).
Exposes POST /quality-check for pipeline integration.
Run from project root: python ML_Models/vlm_quality_service.py

Why the VLM can be slow (and what we do about it):
- Load time: config had quantization_config → library did slow "Materializing param" loop.
  Fix: load config from a stripped dict (no quantization) so weights load as float16/bf16 once.
- Inference on CPU: 7B-parameter autoregressive generation is inherently slow (~minutes per image).
  Fix: load model once at startup (cached in _model_holder); use torch.inference_mode();
  fewer max_new_tokens (default 28); optional VLM_CPU_FLOAT32=1 if float32 is faster on your CPU.
- Env: VLM_CPU_FLOAT32=1 use float32 on CPU; VLM_MAX_NEW_TOKENS=20 shorten reply (faster).
"""
from __future__ import annotations

import os
import sys
import tempfile
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Model path: env VLM_MODEL_DIR (Docker mount) or local sibling folder.
# Use dental_vlm_merged (full merged model) or dental_vlm_lora (LoRA adapter; service loads base + adapter).
BASE = os.path.dirname(os.path.abspath(__file__))
_VLM_DEFAULT = os.path.join(BASE, "dental_vlm_merged")
VLM_MODEL_DIR = os.environ.get("VLM_MODEL_DIR", "").strip() or _VLM_DEFAULT

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class QualityCheckResponse(BaseModel):
    is_acceptable: bool
    analysis: str
    quality_score: float
    status: str  # "accepted" | "rejected"


def _is_lora_dir(path: str) -> bool:
    """True if path looks like a PEFT LoRA adapter dir (adapter_config + adapter weights, no full model)."""
    if not path or not os.path.isdir(path):
        return False
    has_adapter = os.path.isfile(os.path.join(path, "adapter_config.json")) and (
        os.path.isfile(os.path.join(path, "adapter_model.safetensors"))
        or os.path.isfile(os.path.join(path, "adapter_model.bin"))
    )
    has_full_model = os.path.isfile(os.path.join(path, "config.json")) and (
        os.path.isfile(os.path.join(path, "model.safetensors"))
        or any(f.startswith("model.") and f.endswith(".safetensors") for f in (os.listdir(path) or []))
    )
    return bool(has_adapter and not has_full_model)


def load_vlm():
    """Load VLM: either merged (dental_vlm_merged) or base + LoRA (dental_vlm_lora)."""
    if not os.path.isdir(VLM_MODEL_DIR):
        raise FileNotFoundError(f"VLM model dir not found: {VLM_MODEL_DIR}")
    import torch
    from transformers import Qwen2VLForConditionalGeneration, AutoProcessor
    from qwen_vl_utils import process_vision_info

    use_cuda = torch.cuda.is_available()
    if use_cuda:
        os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
    if use_cuda:
        dtype = torch.bfloat16
    else:
        dtype = torch.float32 if os.environ.get("VLM_CPU_FLOAT32", "").strip().lower() in ("1", "true", "yes") else torch.float16

    if _is_lora_dir(VLM_MODEL_DIR):
        return _load_vlm_lora(VLM_MODEL_DIR, dtype, use_cuda, process_vision_info)
    return _load_vlm_merged(VLM_MODEL_DIR, dtype, use_cuda, process_vision_info)


def _load_vlm_lora(adapter_dir: str, dtype, use_cuda: bool, process_vision_info):
    """Load base model from adapter_config base_model_name_or_path then PEFT adapter."""
    import json as _json
    with open(os.path.join(adapter_dir, "adapter_config.json"), "r") as f:
        adapter_cfg = _json.load(f)
    base_name = adapter_cfg.get("base_model_name_or_path") or os.environ.get("VLM_BASE_MODEL") or "unsloth/qwen2-vl-2b-instruct-bnb-4bit"
    logger.info(f"Loading VLM LoRA: base={base_name}, adapter={adapter_dir}")
    from transformers import Qwen2VLForConditionalGeneration, AutoProcessor
    import torch
    model = Qwen2VLForConditionalGeneration.from_pretrained(
        base_name,
        dtype=dtype,
        trust_remote_code=True,
        low_cpu_mem_usage=True,
    )
    try:
        from peft import PeftModel
        model = PeftModel.from_pretrained(model, adapter_dir, is_trainable=False)
        model = model.merge_and_unload()
    except Exception as e:
        logger.warning(f"PEFT merge_and_unload failed: {e}; using adapter as-is")
    device = torch.device("cuda" if use_cuda else "cpu")
    model = model.to(device)
    model.eval()
    processor = AutoProcessor.from_pretrained(adapter_dir, trust_remote_code=True)
    logger.info("VLM (base + LoRA) loaded successfully")
    return model, processor, process_vision_info


def _load_vlm_merged(model_dir: str, dtype, use_cuda: bool, process_vision_info):
    """Load full merged model (e.g. dental_vlm_merged)."""
    import json as _json
    import copy as _copy
    import torch
    from transformers import Qwen2VLForConditionalGeneration, AutoProcessor, AutoConfig
    cfg_path = os.path.join(model_dir, "config.json")
    with open(cfg_path, "r") as _f:
        _cfg = _copy.deepcopy(_json.load(_f))
    if "quantization_config" in _cfg:
        del _cfg["quantization_config"]
    if isinstance(_cfg.get("text_config"), dict) and "quantization_config" in _cfg["text_config"]:
        del _cfg["text_config"]["quantization_config"]
    with tempfile.TemporaryDirectory() as _tmp:
        _tmp_cfg = os.path.join(_tmp, "config.json")
        with open(_tmp_cfg, "w") as _f:
            _json.dump(_cfg, _f, indent=2)
        config = AutoConfig.from_pretrained(_tmp, trust_remote_code=True)
    logger.info("Loaded config without quantization_config (loading raw weights)")
    logger.info(f"Loading VLM from {model_dir} (dtype={dtype}, cuda={use_cuda})")
    model = Qwen2VLForConditionalGeneration.from_pretrained(
        model_dir,
        config=config,
        dtype=dtype,
        low_cpu_mem_usage=True,
        trust_remote_code=True,
    )
    if hasattr(model, "lm_head") and hasattr(model.model, "embed_tokens"):
        model.lm_head.weight = model.model.embed_tokens.weight
        logger.info("Tied lm_head.weight to embed_tokens.weight")
    device = torch.device("cuda" if use_cuda else "cpu")
    model = model.to(device)
    model.eval()
    processor = AutoProcessor.from_pretrained(model_dir, trust_remote_code=True)
    logger.info("VLM loaded successfully")
    return model, processor, process_vision_info


# Lazy init
_model_holder: Optional[tuple] = None


def get_vlm():
    global _model_holder
    if _model_holder is None:
        logger.info("Loading VLM (first time)...")
        _model_holder = load_vlm()
    return _model_holder


def run_quality_check(image_path: str) -> dict:
    """Run VLM quick check on image file path. Returns dict with is_acceptable, analysis, etc."""
    model, processor, process_vision_info = get_vlm()
    import time as _time
    import torch

    device = next(model.parameters()).device
    prompt = "Is this a valid, clear dental image suitable for automated analysis? Reply ACCEPT or REJECT and one sentence why."
    messages = [
        {
            "role": "user",
            "content": [
                {"type": "image", "image": image_path},
                {"type": "text", "text": prompt},
            ],
        }
    ]
    _t0 = _time.time()
    text = processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    image_inputs, video_inputs = process_vision_info(messages)
    inputs = processor(
        text=[text],
        images=image_inputs,
        videos=video_inputs,
        padding=True,
        return_tensors="pt",
    )
    inputs = {k: v.to(device) if hasattr(v, "to") else v for k, v in inputs.items()}
    preprocess_time = _time.time() - _t0
    logger.info(f"VLM preprocess (vision+tokenize) done in {preprocess_time:.1f}s")

    # Short answer: ACCEPT/REJECT + one sentence. Fewer tokens = faster on CPU.
    max_new_tokens = int(os.environ.get("VLM_MAX_NEW_TOKENS", "28"))
    max_new_tokens = min(max(8, max_new_tokens), 64)
    _t1 = _time.time()
    with torch.inference_mode():
        output_ids = model.generate(**inputs, max_new_tokens=max_new_tokens, do_sample=False, pad_token_id=processor.tokenizer.pad_token_id or processor.tokenizer.eos_token_id)
    gen_time = _time.time() - _t1
    logger.info(f"VLM generation done in {gen_time:.1f}s (total {_time.time() - _t0:.1f}s)")
    output_text = processor.batch_decode(output_ids, skip_special_tokens=True, clean_up_tokenization_spaces=True)[0]
    # Extract only the model reply so prompt text ("Reply ACCEPT or REJECT") doesn't affect parsing
    for sep in ("<|im_start|>assistant", "\nassistant\n", "assistant\n"):
        if sep in output_text:
            response = output_text.split(sep)[-1].strip()
            break
    else:
        response = output_text
    is_accepted = "ACCEPT" in response.upper() and "REJECT" not in response.upper()
    quality_score = 0.85 if is_accepted else 0.35
    return {
        "is_acceptable": is_accepted,
        "analysis": response,
        "quality_score": quality_score,
        "status": "accepted" if is_accepted else "rejected",
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load VLM at startup. If it fails (e.g. OOM), keep the service alive
    and report unhealthy — the backend will gracefully fall back to rule-based checks."""
    if not os.path.isdir(VLM_MODEL_DIR):
        logger.warning(f"VLM model dir not found: {VLM_MODEL_DIR}. Service will return unavailable.")
    else:
        try:
            get_vlm()
        except Exception as e:
            import traceback
            logger.error(f"VLM load failed (service stays alive but unavailable): {e}")
            logger.error(traceback.format_exc())
    yield


app = FastAPI(title="VLM Dental Image Quality Check", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
async def health():
    ok = _model_holder is not None
    return {"status": "healthy" if ok else "unhealthy", "service": "vlm-quality-check"}


@app.post("/quality-check", response_model=QualityCheckResponse)
async def quality_check(file: UploadFile = File(...)):
    """Check if uploaded dental image is good enough for analysis (ACCEPT/REJECT)."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Image file required")
    try:
        content = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read file: {e}")
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    suffix = ".jpg"
    if "png" in (file.content_type or ""):
        suffix = ".png"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(content)
        path = tmp.name
    try:
        result = run_quality_check(path)
        return QualityCheckResponse(**result)
    finally:
        try:
            os.unlink(path)
        except Exception:
            pass


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("VLM_SERVICE_PORT", "8002"))
    uvicorn.run(app, host="0.0.0.0", port=port)
