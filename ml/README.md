# Impact GAM — Week 4 Vehicle Damage CNN & ONNX Inference

This folder contains the complete, reproducible machine learning pipeline for Impact GAM's human-in-the-loop vehicle damage assessment and priority triage workflow.

## Folder Contents
- `train_impact_gam_cnn.ipynb` — 1-click Kaggle GPU notebook (`Tesla T4` / `P100`) that downloads our 3 verified Hugging Face datasets, cleans & deduplicates them via perceptual hashing (`pHash`), trains **Model 1 (`convnext_tiny` Severity CNN)** + **Model 2 (`yolov8n` CarDD Damage Detector)**, calibrates confidence via Temperature Scaling, outputs a confusion matrix & test report, and exports ONNX models (`impact_gam_models.zip`).
- `hf_space/` — Ready-to-deploy **Hugging Face Space (Docker + FastAPI + ONNX Runtime)** microservice serving `GET /health` and `POST /analyze` strictly in RAM (zero image persistence).

## Quick Deployment Steps

### 1. Train & Export on Kaggle (Free GPU, ~20 to 30 min total)
1. Open [kaggle.com](https://www.kaggle.com) -> **Create -> New Notebook**.
2. Click **File -> Import Notebook** and upload `ml/train_impact_gam_cnn.ipynb`.
3. In the right sidebar (**Session options**):
   - **Accelerator:** `GPU T4 x2` (or `GPU P100`)
   - **Internet:** `ON`
4. Click **Run All**.
5. When finished, open the **Output** panel on the right and download **`impact_gam_models.zip`** (contains `severity_cnn.onnx`, `severity_meta.json`, `damage_detector.onnx`, `evaluation_report.json`, and `confusion_matrix.png`).

### 2. Deploy Inference API on a Free Hugging Face Space
1. Go to [huggingface.co/new-space](https://huggingface.co/new-space):
   - **Space SDK:** `Docker` (Blank template)
   - **Hardware:** `CPU basic (free — 2 vCPU, 16 GB RAM)`
   - **Visibility:** Public or Private
2. Upload the files inside `ml/hf_space/` (`README.md`, `Dockerfile`, `requirements.txt`, `app.py`).
3. Upload the 3 trained files from `impact_gam_models.zip` (`severity_cnn.onnx`, `severity_meta.json`, `damage_detector.onnx`) into the Space's `models/` folder (or upload them to a Hugging Face Model repo and set `HF_MODEL_REPO` in Space Variables).
4. In Space **Settings -> Variables and secrets**, add a **New secret**:
   - Name: `AI_SERVICE_SECRET`
   - Value: a strong random secret string (same value you will set in Vercel).
5. Once the Space shows **Running**, test `https://<your-username>-<space-name>.hf.space/health` — it should return `{"status":"ok","severity_model_loaded":true,"detector_model_loaded":true,...}`.

### 3. Connect Impact GAM (Vercel Environment Variables)
Add these two variables in your Vercel project (`impact-gam-challenge` -> **Settings -> Environment Variables**) and redeploy:
- `AI_SERVICE_URL` = `https://<your-username>-<space-name>.hf.space`
- `AI_SERVICE_SECRET` = `<same secret string set on Hugging Face Space>`

Our daily Vercel Cron (`/api/cron/reminders`) automatically pings `${AI_SERVICE_URL}/health` so the free Hugging Face Space stays warm and responsive.
