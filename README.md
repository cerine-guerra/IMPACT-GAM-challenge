<div align="center">
  <img src="./assets/banner.svg" width="100%" alt="Impact GAM — Multilingual AI Insurance Portal and Vehicle Damage Triage" />

  <p align="center">
    <a href="https://impact-gam.vercel.app"><b>Live Demo ↗</b></a>
    &nbsp;·&nbsp;
    <a href="#architecture"><b>Architecture</b></a>
    &nbsp;·&nbsp;
    <a href="#ai-damage-triage--algerian-valuation-architecture"><b>ONNX Vision Pipeline</b></a>
    &nbsp;·&nbsp;
    <a href="#local-development"><b>Local Setup</b></a>
  </p>
</div>

---

## 1. Project Introduction

**Impact GAM** is a production-oriented, multilingual (**French · English · Arabic RTL**) digital insurance portal built for **GAM Assurance (Algeria)** during the **GAM Assurance × Crearena — IMPACT Buildathon (Module M2)**.

It unifies four strictly isolated user workspaces (**Client · Prospect · Staff · Admin**) behind a single authentication gateway, pairing Supabase PostgreSQL Row Level Security with an in-house **ConvNeXt-Tiny + YOLO11s ONNX computer-vision vehicle damage triage ensemble** executed natively inside serverless Node.js.

## 2. Problem Statement

Traditional auto-insurance claim intake and triage involve fragmented manual photo reviews, delayed repair-cost estimates, inconsistent SLA prioritization for non-driveable vehicles, and weak role separation across policyholders, prospects, advisors, and governance administrators. Impact GAM streamlines end-to-end digital intake, automated multi-angle damage triage, coverage-aware DZD estimation, and auditable internal governance.

## 3. Main Features

- **Client Workspace (`/dashboard`)**: View linked policies with `Africa/Algiers` expiration countdowns, request renewals, submit accident pre-declarations with GPS & private photo uploads, track active claims and confirmed GAM engineer appointments, manage complaints with private attachments, simulate quotes, maintain vehicle logbooks, locate agencies, and consult the trilingual GAM Assistant.
- **Prospect Workspace (`/dashboard`)**: Scoped onboarding workspace for non-policyholders featuring quote simulation, agency directory, roadside assistance info, GAM Assistant, and self-service policy linking to upgrade to Client status.
- **Staff Workspace (`/staff`)**: Master–detail **Claims & AI Triage** desk with scroll-morphing priority filters, multi-angle ConvNeXt-Tiny + YOLO11s damage inspection, Algerian workshop repair vs. GAM pack payout breakdown, engineer scheduling, complaints ticketing, quote/renewal processing, and transactional CSV policy sync.
- **Admin Governance Console (`/admin`)**: Strictly Admin-only command center featuring portfolio analytics, per-staff activity tracking, Staff & Admin authorization workflow (pending access approvals, revocations, direct provisioning), and searchable audit logs.
- **Interoperability & PWA**: OpenAPI 3.1 M1 integration endpoints (`/api/v1/m1/spec`, `/api/v1/m1/summary`), installable Web App Manifest, and Service Worker with `/offline` fallback.

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & App Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, Lucide Icons, React-PDF |
| **Backend & Security** | Next.js Route Handlers, `proxy.ts` session middleware, HTTP Security Headers (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), sliding-window rate limiting & origin checks |
| **Database, Auth & Storage** | Supabase (PostgreSQL 17, Row Level Security, hardened `SECURITY DEFINER` RPCs, Email OTP + Password Auth, Private Storage buckets with batched signed URLs) |
| **In-House Computer Vision AI** | PyTorch, `timm` (**ConvNeXt-Tiny**), Ultralytics (**YOLO11s** CarDD 6-class detector), exported to **ONNX** and executed via `onnxruntime-node` + `sharp` with Test-Time Augmentation (TTA) & multi-angle fusion |
| **Email & Scheduling** | Mailjet Transactional Email API v3.1 (idempotent dispatch with retry/backoff & audit log), Vercel Cron (`/api/cron/reminders`) |
| **Hosting & Artifacts** | Vercel, GitHub, Hugging Face CDN (ONNX model hosting) |

## 5. Architecture

```mermaid
flowchart LR
  U[Client / Prospect / Staff / Admin] --> P[Next.js 16 App Router + proxy.ts RBAC]
  P --> API[Route Handlers + Rate Limiter]
  API --> SB[(Supabase PostgreSQL 17 + RLS + Private Storage)]
  API --> ONNX[onnxruntime-node + sharp<br/>ConvNeXt-Tiny + YOLO11s]
  ONNX --> VAL[Algerian Valuation & Ordonnance 95-07 Engine]
  API --> MJ[Mailjet v3.1 Email & Vercel Cron]
  API --> M1[OpenAPI 3.1 /api/v1/m1/*]
```

## 6. AI Damage Triage & Algerian Valuation Architecture

1. **Dual-Model ONNX Vision Ensemble (`lib/onnx-damage-inference.ts`)**
   - **Severity Classifier (`severity_cnn.onnx`)**: `ConvNeXt-Tiny` trained on 4,003 deduplicated vehicle damage images (`DrBimmer`, `Arslan`, `CarDD`) with temperature scaling (`T = 1.1273`) — **84.69% test accuracy**, **85.33% macro-F1**.
   - **Damage Part Detector (`damage_detector.onnx`)**: `YOLO11s` trained on peer-reviewed **CarDD** (4,000 privacy-blurred images across 6 classes: `dent`, `scratch`, `crack`, `shattered_glass`, `broken_lamp`, `flat_tire`) — **74.63% mAP@50**, **78.5% precision**.
   - **Multi-Angle Fusion & TTA**: Combines up to 6 accident photos per claim with horizontal-flip Test-Time Augmentation and photo quality checks.
2. **Decoupled Algerian Pricing & GAM Coverage Engine (`lib/damage-triage.ts`)**
   - Kept decoupled from neural weights so internal actuarial tariffs can be updated without retraining models.
   - Separates **Estimated Workshop Repair Cost** (2025/2026 Algerian bodywork & vehicle-make tiers) from **Estimated GAM Indemnification** under **Ordonnance 95-07** rules (`Pack Premium`, `Pack Tous Risques`, `Pack Dommage`, `Pack Confort`, `Pack Collision`, `Pack RC + Bris de glace`, `Pack Économique`, `Pack Base`).
   - **Driveability-First SLA Routing**: Non-driveable damages (`shattered_glass`, `flat_tire`, `severe`) automatically route to **URGENT (24h / 1 Algerian working day)**, skipping Friday–Saturday weekends (`Africa/Algiers`).

## 7. Security & Governance

- **4-Role RBAC (`Client`, `Prospect`, `Staff`, `Admin`)**: Enforced across `proxy.ts`, server components, API routes, and PostgreSQL RPCs (`is_staff()`, `is_admin()`, `get_my_portal_role()`).
- **Mandatory Admin Authorization**: Internal access requests (`/register/internal`) start in `pending` status on `/pending-approval` until explicitly authorized by an active Admin in `/admin` (self-approval and self-revocation blocked at the database layer).
- **Data Isolation & Compliance**: Row Level Security across all tables, exclusive `UNIQUE(policy_id)` ownership, private storage buckets with short-lived batched signed URLs, Law 18-07 / 25-11 acknowledgement logging, and PII redaction in the GAM Assistant.

## 8. Folder Structure

```text
IMPACT-GAM-challenge/
├── app/                   # Next.js App Router pages (dashboard, staff, admin, auth, API routes)
├── components/            # Modular UI components, RTL-aware navigation, triage views
├── lib/                   # ONNX inference, Algerian valuation engine, Supabase & Mailjet clients
├── ml/                    # Training notebooks & ONNX export pipelines
├── public/                # PWA manifest, Service Worker, legal reference PDFs (Law 18-07 / 25-11)
├── proxy.ts               # Session & role-based edge/request protection
├── .env.example           # Required environment variable template
└── package.json           # Dependencies & verification scripts
```

## 9. Installation, Configuration & Local Development

> Never commit `.env.local`, API keys, or real user credentials.

```bash
git clone https://github.com/cerine-guerra/IMPACT-GAM-challenge.git
cd IMPACT-GAM-challenge
cp .env.example .env.local   # Fill in your Supabase, Mailjet, Cron & M1 keys
npm install
```

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start local Next.js development server |
| `npm test` | Run automated unit & security guardrail tests |
| `npm run lint` | Run ESLint static checks |
| `npm run build` | Verify full TypeScript compilation & production build |

## 10. Known Limitations & Future Improvements

- ONNX model weights are fetched on cold start and cached in `/tmp`; moving inference to a dedicated warm worker pool would further reduce cold-start latency under high traffic.
- Expanding CarDD training sets with local Algerian fleet lighting/weather conditions can further improve minority-class detection recall.
