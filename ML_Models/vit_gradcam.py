"""
Grad-CAM for ViT (google/vit-base-patch16-224) loaded from SafeTensors via HuggingFace.
Takes an image input and returns a heatmap overlay showing which areas the model focused on.

Usage:
  python vit_gradcam.py --image path/to/image.jpg [--model-dir .] [--output heatmap.jpg]
  python vit_gradcam.py --image path/to/image.jpg --model-dir ./dental_vit_safetensors
"""

from __future__ import annotations

import argparse
import os
import sys
from typing import Tuple, Optional

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

# HuggingFace ViT
from transformers import ViTImageProcessor, ViTForImageClassification


# ViT patch grid for 224x224 input
PATCH_SIZE = 16
IMG_SIZE = 224
GRID_H = GRID_W = IMG_SIZE // PATCH_SIZE  # 14


def load_model_and_processor(
    model_dir: Optional[str] = None,
    device: str = "cpu",
) -> Tuple[ViTForImageClassification, ViTImageProcessor]:
    """
    Load ViT from a local directory (SafeTensors) or from HuggingFace.
    model_dir: path to folder with config.json and model.safetensors (or pytorch_model.bin).
              If None, uses 'google/vit-base-patch16-224' from hub.
    """
    device = torch.device(device if torch.cuda.is_available() or device == "cuda" else "cpu")
    if model_dir and os.path.isdir(model_dir):
        model = ViTForImageClassification.from_pretrained(model_dir)
        processor = ViTImageProcessor.from_pretrained(model_dir)
    else:
        model = ViTForImageClassification.from_pretrained("google/vit-base-patch16-224")
        processor = ViTImageProcessor.from_pretrained("google/vit-base-patch16-224")
    model = model.to(device).eval()
    return model, processor


def prepare_image(
    image_path: str,
    processor: ViTImageProcessor,
    device: torch.device,
) -> Tuple[torch.Tensor, np.ndarray]:
    """Load image, preprocess for ViT, return tensor and RGB numpy for overlay."""
    pil = Image.open(image_path).convert("RGB")
    rgb_np = np.array(pil.resize((IMG_SIZE, IMG_SIZE))) / 255.0  # (H,W,3) float 0-1
    inputs = processor(images=pil, return_tensors="pt")
    inp = inputs["pixel_values"].to(device)
    return inp, rgb_np


def grad_cam_vit(
    model: ViTForImageClassification,
    input_tensor: torch.Tensor,
    target_layer,
    device: torch.device,
    target_class_idx: Optional[int] = None,
) -> np.ndarray:
    """
    Compute Grad-CAM for ViT.
    target_layer: e.g. model.vit.encoder.layer[-1].attention.attention (output of patch tokens).
    Returns 2D heatmap (H, W) in range [0, 1] (14x14 for ViT, will be resized by caller).
    """
    model.eval()
    activations = None
    gradients = None

    def forward_hook(module, inp, out):
        nonlocal activations
        activations = out[0]  # (B, 1+196, dim) for last attention output

    def backward_hook(module, grad_inp, grad_out):
        nonlocal gradients
        gradients = grad_out[0]

    handle_f = target_layer.register_forward_hook(forward_hook)
    handle_b = target_layer.register_full_backward_hook(backward_hook)

    try:
        input_tensor = input_tensor.requires_grad_(True)
        logits = model(input_tensor).logits  # (B, num_classes)
        if target_class_idx is None:
            target_class_idx = logits[0].argmax().item()
        score = logits[0, target_class_idx]
        model.zero_grad()
        score.backward()

        # activations: (1, 197, dim), gradients: (1, 197, dim)
        # Drop class token
        a = activations[:, 1:, :].detach()  # (1, 196, C)
        g = gradients[:, 1:, :].detach()    # (1, 196, C)
        weights = g.mean(dim=-1)  # (1, 196)
        cam = (weights.unsqueeze(-1) * a).sum(dim=-1)  # (1, 196)
        cam = F.relu(cam)
        cam = cam.cpu().numpy().reshape(GRID_H, GRID_W)
        cam = cam - cam.min()
        if cam.max() > 0:
            cam = cam / cam.max()
        return cam
    finally:
        handle_f.remove()
        handle_b.remove()


def _jet_colormap(x: np.ndarray) -> np.ndarray:
    """Simple jet-like colormap: x in [0,1] -> RGB (H,W,3)."""
    x = np.clip(x, 0, 1)
    r = np.clip(1.5 - 2 * np.abs(x - 0.25), 0, 1)
    g = np.clip(1.5 - 2 * np.abs(x - 0.5), 0, 1)
    b = np.clip(1.5 - 2 * np.abs(x - 0.75), 0, 1)
    return np.stack([r, g, b], axis=-1)


def overlay_heatmap_on_image(rgb: np.ndarray, heatmap: np.ndarray) -> np.ndarray:
    """Overlay 2D heatmap on RGB image. heatmap is (H,W), resized to rgb shape."""
    h, w = rgb.shape[:2]
    heatmap_pil = Image.fromarray((255 * np.clip(heatmap, 0, 1).astype(np.float32)).astype(np.uint8))
    heatmap_resized = np.array(heatmap_pil.resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0
    heatmap_colored = _jet_colormap(heatmap_resized)
    overlay = rgb * 0.5 + heatmap_colored * 0.5
    return np.clip(overlay, 0, 1).astype(np.float32)


def run_gradcam(
    image_path: str,
    model_dir: Optional[str] = None,
    device: str = "cpu",
    output_path: Optional[str] = None,
    target_class_idx: Optional[int] = None,
) -> np.ndarray:
    """
    Run Grad-CAM on image and return heatmap overlay (RGB numpy array 0-1).
    If output_path is set, also save the overlay image.
    """
    model, processor = load_model_and_processor(model_dir=model_dir, device=device)
    dev = next(model.parameters()).device

    # ViT encoder last layer output (patch + class tokens); we use patch tokens for spatial CAM
    target_layer = model.vit.encoder.layer[-1]
    input_tensor, rgb_np = prepare_image(image_path, processor, dev)

    heatmap = grad_cam_vit(
        model,
        input_tensor,
        target_layer,
        dev,
        target_class_idx=target_class_idx,
    )

    # Resize heatmap from 14x14 to image size for overlay
    overlay = overlay_heatmap_on_image(rgb_np, heatmap)

    if output_path:
        out_img = (np.clip(overlay, 0, 1) * 255).astype(np.uint8)
        Image.fromarray(out_img).save(output_path)
        print(f"Saved heatmap overlay to {output_path}")

    return overlay


def main():
    parser = argparse.ArgumentParser(
        description="Grad-CAM for ViT (google/vit-base-patch16-224) - heatmap overlay"
    )
    parser.add_argument(
        "--image",
        type=str,
        required=True,
        help="Path to input image",
    )
    parser.add_argument(
        "--model-dir",
        type=str,
        default=None,
        help="Path to ViT model dir (SafeTensors/config). Default: HuggingFace hub.",
    )
    parser.add_argument(
        "--output",
        type=str,
        default="vit_gradcam_overlay.jpg",
        help="Output path for heatmap overlay image",
    )
    parser.add_argument(
        "--device",
        type=str,
        default="cpu",
        choices=("cpu", "cuda"),
        help="Device for inference",
    )
    parser.add_argument(
        "--target-class",
        type=int,
        default=None,
        help="Class index for Grad-CAM (default: predicted class)",
    )
    args = parser.parse_args()

    if not os.path.isfile(args.image):
        print(f"Error: image not found: {args.image}", file=sys.stderr)
        sys.exit(1)

    run_gradcam(
        image_path=args.image,
        model_dir=args.model_dir,
        device=args.device,
        output_path=args.output,
        target_class_idx=args.target_class,
    )
    print("Done.")


if __name__ == "__main__":
    main()
