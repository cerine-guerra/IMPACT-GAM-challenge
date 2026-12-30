import hmac
import io
import json
import os
import time
from pathlib import Path
from typing import Any

import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from PIL import Image, ImageOps

MODELS_DIR = Path(os.getenv("MODELS_DIR", "/app/models"))
AI_SERVICE_SECRET = os.getenv("AI_SERVICE_SECRET", "").strip()
HF_MODEL_REPO = os.getenv("HF_MODEL_REPO", "").strip()
HF_TOKEN = os.getenv("HF_TOKEN", "").strip() or None
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB

DEFAULT_SEVERITY_CLASSES = ["no_damage", "minor", "moderate", "severe"]
DETECTOR_CLASSES = [
    "dent",
    "scratch",
    "crack",
    "shattered_glass",
    "broken_lamp",
    "flat_tire",
]

app = FastAPI(title="Impact GAM Vehicle Damage AI", version="1.0.0")

severity_session: ort.InferenceSession | None = None
detector_session: ort.InferenceSession | None = None
severity_meta: dict[str, Any] = {
    "model_version": "impact-gam-severity-convnext-tiny-v1",
    "classes": DEFAULT_SEVERITY_CLASSES,
    "img_size": 256,
    "mean": [0.485, 0.456, 0.406],
    "std": [0.229, 0.224, 0.225],
    "temperature": 1.0,
}


def maybe_download_models() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    if not HF_MODEL_REPO:
        return
    from huggingface_hub import hf_hub_download

    for fname in ["severity_cnn.onnx", "severity_meta.json", "damage_detector.onnx"]:
        dest = MODELS_DIR / fname
        if dest.exists():
            continue
        try:
            hf_hub_download(
                repo_id=HF_MODEL_REPO,
                filename=fname,
                local_dir=str(MODELS_DIR),
                token=HF_TOKEN,
            )
        except Exception as exc:
            print(f"[warn] Could not download {fname} from {HF_MODEL_REPO}: {exc}")


def load_models() -> None:
    global severity_session, detector_session, severity_meta
    maybe_download_models()

    meta_path = MODELS_DIR / "severity_meta.json"
    if meta_path.exists():
        severity_meta = json.loads(meta_path.read_text(encoding="utf-8"))

    sev_path = MODELS_DIR / "severity_cnn.onnx"
    if sev_path.exists():
        severity_session = ort.InferenceSession(
            str(sev_path), providers=["CPUExecutionProvider"]
        )
        print(f"[ok] Loaded severity CNN: {sev_path.name}")
    else:
        print(f"[warn] Severity model not found at {sev_path}")

    det_path = MODELS_DIR / "damage_detector.onnx"
    if det_path.exists():
        detector_session = ort.InferenceSession(
            str(det_path), providers=["CPUExecutionProvider"]
        )
        print(f"[ok] Loaded CarDD detector: {det_path.name}")
    else:
        print(f"[warn] Detector model not found at {det_path} (optional)")


@app.on_event("startup")
def startup_event() -> None:
    load_models()


def verify_bearer(authorization: str | None) -> None:
    if not AI_SERVICE_SECRET:
        return
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")
    provided = authorization.removeprefix("Bearer ").strip()
    if not hmac.compare_digest(provided, AI_SERVICE_SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized")


def assess_image_quality(im: Image.Image) -> tuple[bool, list[str]]:
    warnings: list[str] = []
    w, h = im.size
    if w < 160 or h < 160:
        warnings.append("low_resolution")

    gray = np.asarray(im.convert("L").resize((256, 256)), dtype=np.float32)
    mean_luma = float(gray.mean())
    if mean_luma < 25.0:
        warnings.append("too_dark")
    elif mean_luma > 235.0:
        warnings.append("overexposed")

    # Simple 2D Laplacian variance sharpness check (pure NumPy)
    lap = (
        -4.0 * gray[1:-1, 1:-1]
        + gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
    )
    sharpness = float(lap.var())
    if sharpness < 35.0:
        warnings.append("blurry_image")

    return (len(warnings) == 0, warnings)


def run_severity_cnn(im: Image.Image) -> dict[str, Any]:
    if severity_session is None:
        raise HTTPException(
            status_code=503,
            detail="Severity CNN model is not loaded yet. Upload severity_cnn.onnx to models/.",
        )
    img_size = int(severity_meta.get("img_size", 256))
    mean = np.array(severity_meta.get("mean", [0.485, 0.456, 0.406]), dtype=np.float32)
    std = np.array(severity_meta.get("std", [0.229, 0.224, 0.225]), dtype=np.float32)
    temperature = float(severity_meta.get("temperature", 1.0))
    classes: list[str] = list(severity_meta.get("classes", DEFAULT_SEVERITY_CLASSES))

    resized = im.resize((img_size, img_size), Image.Resampling.BICUBIC)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    arr = (arr - mean) / std
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :].astype(np.float32)

    input_name = severity_session.get_inputs()[0].name
    logits = severity_session.run(None, {input_name: tensor})[0][0].astype(np.float64)
    scaled = logits / max(temperature, 0.1)
    scaled -= scaled.max()
    exp_s = np.exp(scaled)
    probs = exp_s / exp_s.sum()

    top_idx = int(np.argmax(probs))
    return {
        "severity": classes[top_idx],
        "confidence": round(float(probs[top_idx]), 4),
        "probabilities": {c: round(float(probs[i]), 4) for i, c in enumerate(classes)},
    }


def compute_iou(box: np.ndarray, boxes: np.ndarray) -> np.ndarray:
    x1 = np.maximum(box[0], boxes[:, 0])
    y1 = np.maximum(box[1], boxes[:, 1])
    x2 = np.minimum(box[2], boxes[:, 2])
    y2 = np.minimum(box[3], boxes[:, 3])
    inter = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    area_a = max(0.0, (box[2] - box[0]) * (box[3] - box[1]))
    area_b = np.maximum(0.0, (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1]))
    return inter / np.maximum(area_a + area_b - inter, 1e-6)


def nms(boxes: np.ndarray, scores: np.ndarray, iou_thresh: float = 0.45) -> list[int]:
    order = scores.argsort()[::-1]
    keep: list[int] = []
    while order.size > 0:
        i = int(order[0])
        keep.append(i)
        if order.size == 1:
            break
        ious = compute_iou(boxes[i], boxes[order[1:]])
        order = order[1:][ious <= iou_thresh]
    return keep


def run_cardd_detector(
    im: Image.Image, conf_thresh: float = 0.28, iou_thresh: float = 0.45
) -> tuple[list[dict[str, Any]], float]:
    if detector_session is None:
        return [], 0.0

    orig_w, orig_h = im.size
    target = 640
    scale = min(target / orig_w, target / orig_h)
    new_w, new_h = int(round(orig_w * scale)), int(round(orig_h * scale))
    pad_x = (target - new_w) // 2
    pad_y = (target - new_h) // 2

    canvas = Image.new("RGB", (target, target), (114, 114, 114))
    canvas.paste(im.resize((new_w, new_h), Image.Resampling.BILINEAR), (pad_x, pad_y))
    arr = np.asarray(canvas, dtype=np.float32) / 255.0
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :].astype(np.float32)

    input_name = detector_session.get_inputs()[0].name
    raw = detector_session.run(None, {input_name: tensor})[0]
    # Ultralytics YOLOv8 output: (1, 4 + nc, 8400) -> transpose to (8400, 4 + nc)
    preds = raw[0].T
    if preds.shape[1] < 4 + len(DETECTOR_CLASSES):
        return [], 0.0

    class_scores = preds[:, 4 : 4 + len(DETECTOR_CLASSES)]
    class_ids = np.argmax(class_scores, axis=1)
    confs = class_scores[np.arange(len(class_scores)), class_ids]
    mask = confs >= conf_thresh
    if not np.any(mask):
        return [], 0.0

    filtered = preds[mask]
    f_confs = confs[mask]
    f_cids = class_ids[mask]

    cx, cy, bw, bh = filtered[:, 0], filtered[:, 1], filtered[:, 2], filtered[:, 3]
    x1 = np.clip((cx - bw / 2.0 - pad_x) / scale / orig_w, 0.0, 1.0)
    y1 = np.clip((cy - bh / 2.0 - pad_y) / scale / orig_h, 0.0, 1.0)
    x2 = np.clip((cx + bw / 2.0 - pad_x) / scale / orig_w, 0.0, 1.0)
    y2 = np.clip((cy + bh / 2.0 - pad_y) / scale / orig_h, 0.0, 1.0)
    boxes = np.stack([x1, y1, x2, y2], axis=1)

    detections: list[dict[str, Any]] = []
    for cid in np.unique(f_cids):
        idx = np.where(f_cids == cid)[0]
        keep = nms(boxes[idx], f_confs[idx], iou_thresh=iou_thresh)
        for k in keep:
            b = boxes[idx[k]]
            detections.append(
                {
                    "label": DETECTOR_CLASSES[int(cid)],
                    "confidence": round(float(f_confs[idx[k]]), 4),
                    "bbox_norm": [
                        round(float(b[0]), 4),
                        round(float(b[1]), 4),
                        round(float(b[2]), 4),
                        round(float(b[3]), 4),
                    ],
                }
            )

    detections.sort(key=lambda d: d["confidence"], reverse=True)
    detections = detections[:15]

    # Union damaged area % on a 100x100 raster grid (no double counting overlaps)
    grid = np.zeros((100, 100), dtype=np.uint8)
    for d in detections:
        bx1, by1, bx2, by2 = d["bbox_norm"]
        gx1, gx2 = int(bx1 * 100), max(int(bx1 * 100) + 1, int(bx2 * 100))
        gy1, gy2 = int(by1 * 100), max(int(by1 * 100) + 1, int(by2 * 100))
        grid[gy1:gy2, gx1:gx2] = 1
    affected_area_pct = round(float(grid.mean() * 100.0), 2)

    return detections, affected_area_pct


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "severity_model_loaded": severity_session is not None,
        "detector_model_loaded": detector_session is not None,
        "model_version": severity_meta.get("model_version", "unknown"),
    }


@app.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    verify_bearer(authorization)

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 10 MB limit")

    try:
        im = Image.open(io.BytesIO(content))
        im = ImageOps.exif_transpose(im).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or unsupported image file")

    t0 = time.perf_counter()
    quality_ok, quality_warnings = assess_image_quality(im)
    sev_result = run_severity_cnn(im)
    detections, affected_area_pct = run_cardd_detector(im)
    inference_ms = int(round((time.perf_counter() - t0) * 1000))

    return {
        "model_version": severity_meta.get("model_version", "impact-gam-severity-v1"),
        "detector_enabled": detector_session is not None,
        "severity": sev_result["severity"],
        "confidence": sev_result["confidence"],
        "probabilities": sev_result["probabilities"],
        "detections": detections,
        "affected_area_pct": affected_area_pct,
        "image_quality_ok": quality_ok,
        "quality_warnings": quality_warnings,
        "inference_ms": inference_ms,
    }
