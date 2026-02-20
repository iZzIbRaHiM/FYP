"""
Test VLM quality-check service: health + POST image + measure inference time.
Usage:
  python ML_Models/test_vlm_service.py [--url URL] [--image PATH]
Default URL: http://localhost:8002. If --image omitted, creates a small test PNG.
"""
import argparse
import sys
import time

try:
    import requests
except ImportError:
    print("Install requests: pip install requests")
    sys.exit(1)


def main():
    p = argparse.ArgumentParser(description="Test VLM quality-check service")
    p.add_argument("--url", default="http://localhost:8002", help="VLM service base URL")
    p.add_argument("--image", default=None, help="Path to image file (default: create minimal PNG)")
    args = p.parse_args()

    base = args.url.rstrip("/")
    health_url = f"{base}/health"
    quality_url = f"{base}/quality-check"

    # 1) Health check
    print("1) Health check...")
    try:
        r = requests.get(health_url, timeout=10)
        r.raise_for_status()
        data = r.json()
        status = data.get("status", "unknown")
        print(f"   {health_url} -> {data}")
        if status != "healthy":
            print("   VLM model not loaded; service is up but quality-check will fail. Start the service and wait for model load.")
            sys.exit(1)
    except requests.RequestException as e:
        print(f"   Failed: {e}")
        print("   Is the VLM service running? Start with: python ML_Models/vlm_quality_service.py")
        sys.exit(1)

    # 2) Prepare image
    if args.image:
        try:
            with open(args.image, "rb") as f:
                img_bytes = f.read()
        except Exception as e:
            print(f"   Failed to read image {args.image}: {e}")
            sys.exit(1)
        content_type = "image/png" if args.image.lower().endswith(".png") else "image/jpeg"
        print(f"2) Using image: {args.image} ({len(img_bytes)} bytes)")
    else:
        # Create a valid small RGB image (VLM vision encoder needs a real image)
        try:
            from PIL import Image
            import io
            img = Image.new("RGB", (224, 224), color=(240, 240, 245))
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            img_bytes = buf.getvalue()
            content_type = "image/png"
            print("2) Using generated 224x224 test image (PNG)")
        except ImportError:
            # Fallback: minimal PNG (may fail with "broken data stream" on some VLMs)
            img_bytes = (
                b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
                b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05"
                b"\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
            )
            content_type = "image/png"
            print("2) Using minimal in-memory test PNG (install Pillow for a proper test image)")

    # 3) Quality check with timing
    print("3) POST /quality-check (measuring inference time)...")
    t0 = time.perf_counter()
    try:
        r = requests.post(
            quality_url,
            files={"file": ("test.png", img_bytes, content_type)},
            timeout=600,
        )
        elapsed = time.perf_counter() - t0
        r.raise_for_status()
        data = r.json()
        print(f"   Response ({elapsed:.1f}s total):")
        print(f"   - status:    {data.get('status')}")
        print(f"   - acceptable: {data.get('is_acceptable')}")
        print(f"   - score:    {data.get('quality_score')}")
        print(f"   - analysis:  {data.get('analysis', '')[:200]}")
        print(f"   Inference time (client): {elapsed:.1f}s")
    except requests.RequestException as e:
        elapsed = time.perf_counter() - t0
        print(f"   Failed after {elapsed:.1f}s: {e}")
        if hasattr(e, "response") and e.response is not None:
            try:
                print(f"   Body: {e.response.text[:500]}")
            except Exception:
                pass
        sys.exit(1)

    print("Done.")


if __name__ == "__main__":
    main()
