---
title: Impact GAM Vehicle Damage AI
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Impact GAM — Vehicle Damage Assessment Inference API

Stateless, privacy-preserving ONNX Runtime inference service for **Impact GAM** (GAM Assurances x Crearena — Module M2).

## Models Loaded
Place the exported ONNX models inside `models/` (or set `HF_MODEL_REPO` to download automatically at startup):
- `models/severity_cnn.onnx` + `models/severity_meta.json` — 4-class ConvNeXt-Tiny severity CNN (`no_damage`, `minor`, `moderate`, `severe`)
- `models/damage_detector.onnx` — CarDD YOLOv8n 6-class damage detector (`dent`, `scratch`, `crack`, `shattered_glass`, `broken_lamp`, `flat_tire`)

## Endpoints
- `GET /health` — Health & loaded-model status (used by daily keep-warm ping)
- `POST /analyze` — Accepts multipart image (`file`), protected by `Authorization: Bearer <AI_SERVICE_SECRET>`, returns JSON predictions strictly in RAM (zero image persistence on disk).

## Required Space Secret
- `AI_SERVICE_SECRET`: Shared bearer token matching `AI_SERVICE_SECRET` in Impact GAM's Vercel Environment Variables.
