# Impact GAM — Intelligent Web Customer, Staff & Admin Portal

> **GAM Assurance × Crearena — IMPACT Buildathon (Module M2)**  
> Multilingual (**French · English · Arabic RTL**), mobile-first insurance portal with in-house computer-vision vehicle damage triage, Algerian coverage valuation, and strict role-based governance (**Client · Prospect · Staff · Admin**).

---

## Project Overview

**Impact GAM** is a full-stack digital insurance platform designed for **GAM Assurance (Algeria)**. It unifies four strictly isolated user workspaces behind a single authentication gateway:

- **Client Workspace (`/dashboard`)**: Verified policyholders view linked policies with `Africa/Algiers` expiration countdowns, request renewals, file accident pre-declarations with GPS & private photo uploads, track active claims & confirmed GAM engineer appointments, manage complaints with private attachments, simulate/manage quotes, maintain vehicle logbooks, locate agencies, and ask the trilingual GAM Assistant.
- **Prospect Workspace (`/dashboard`)**: Restricted onboarding experience for non-policyholders featuring quote simulation, agency directory, roadside assistance info, GAM Assistant, and self-service policy linking to upgrade to Client status.
- **Staff Workspace (`/staff`)**: Operational back-office for authorized GAM advisors featuring a wide master–detail **Claims & AI Triage** desk (with scroll-morphing priority filters, multi-angle CNN + YOLO11s damage detection, Algerian workshop repair vs. GAM pack payout breakdown, and engineer scheduling), complaints ticketing, quote/renewal processing, and transactional CSV policy sync.
- **Admin Governance Console (`/admin`)**: Strictly Admin-only command center featuring platform data visualizations (portfolio by GAM pack, AI severity distribution, operational funnel), per-staff activity tracking, Staff & Admin authorization workflow (pending access approvals, revocations, direct provisioning), and full searchable audit logs.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & App Framework** | Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript 5, Tailwind CSS 4, Lucide Icons, React-PDF |
| **Backend & Serverless API** | Next.js Route Handlers, `proxy.ts` edge/session middleware, HTTP Security Headers (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), sliding-window rate limiting & origin checks |
| **Database, Auth & Storage** | Supabase (PostgreSQL 17, Row Level Security, hardened `SECURITY DEFINER` RPCs, Email OTP + Password Auth, Private Storage buckets with batched signed URLs) |
| **In-House Computer Vision AI** | PyTorch, `timm` (**ConvNeXt-Tiny** severity classifier), Ultralytics (**YOLO11s** CarDD 6-class damage detector), exported to **ONNX** and executed natively inside serverless Node.js via `onnxruntime-node` + `sharp` with Test-Time Augmentation (TTA) and multi-angle fusion |
| **Email & Scheduling** | Mailjet Transactional Email API v3.1 (idempotent dispatch with retry/backoff & audit log), Vercel Cron (`/api/cron/reminders`) |
| **Interoperability & PWA** | OpenAPI 3.1 M1 integration endpoints (`/api/v1/m1/spec`, `/api/v1/m1/summary`), installable Web App Manifest, Service Worker with `/offline` fallback |
| **Hosting & CI/CD** | Vercel (auto-deploys on `main`), GitHub, Hugging Face CDN (ONNX model artifact hosting) |

---

## AI Damage Triage & Algerian Valuation Architecture

1. **Dual-Model ONNX Vision Ensemble (`lib/onnx-damage-inference.ts`):**
   - **Severity Classifier (`severity_cnn.onnx`)**: `ConvNeXt-Tiny` trained on 4,003 deduplicated vehicle damage images (`DrBimmer`, `Arslan`, `CarDD`) with temperature scaling (`T = 1.1273`), achieving **84.69% test accuracy** and **85.33% macro-F1**.
   - **Damage Part Detector (`damage_detector.onnx`)**: `YOLO11s` trained on peer-reviewed **CarDD** (4,000 privacy-blurred images across 6 classes: `dent`, `scratch`, `crack`, `shattered_glass`, `broken_lamp`, `flat_tire`), achieving **74.63% mAP@50** and **78.5% precision**.
   - **Multi-Angle Fusion & TTA**: Combines up to 6 accident photos from different angles per claim with horizontal-flip Test-Time Augmentation and photo quality checks.
2. **Decoupled Algerian Pricing & GAM Coverage Engine (`lib/damage-triage.ts`):**
   - Kept strictly separate from neural weights so GAM Assurance can swap official internal actuarial tariffs without retraining models.
   - Separates **Estimated Workshop Repair Cost** (2025/2026 Algerian bodywork & vehicle-make tiers) from **Estimated GAM Indemnification** according to **Ordonnance 95-07** rules (`Pack Premium`, `Pack Tous Risques`, `Pack Dommage`, `Pack Confort`, `Pack Collision`, `Pack RC + Bris de glace`, `Pack Économique`, `Pack Base`), applying contractual franchises, pack ceilings, total-loss (*valeur vénale*) alerts, and third-party *recours* notices.
   - **Driveability-First SLA Routing**: Non-driveable vehicles (`shattered_glass`, `flat_tire`, or `severe` structural damage) automatically jump to **URGENT (24h / 1 Algerian working day)**, skipping Friday–Saturday weekends (`Africa/Algiers`).

---

## Security & Governance Architecture

- **4-Role RBAC (`Client`, `Prospect`, `Staff`, `Admin`)**: Enforced across `proxy.ts`, server components, API route handlers, and PostgreSQL RPCs (`is_staff()`, `is_admin()`, `get_my_portal_role()`).
- **Mandatory Admin Authorization**: Internal Staff and Admin account requests (`/register/internal`) start with zero elevated roles (`status = 'pending'`) and remain locked on `/pending-approval` until explicitly authorized by an existing active Admin inside `/admin` (self-approval and self-revocation are blocked at the database layer).
- **Admin-Only Audit Logs**: `get_staff_audit_logs()` and `/admin` are locked strictly to `is_admin()`; regular staff cannot read audit logs or modify roles.
- **Data Isolation & Privacy**: Row Level Security across all tables, exclusive `UNIQUE(policy_id)` ownership, private storage buckets with short-lived batched signed URLs, Law 18-07 / 25-11 acknowledgement logging, and PII redaction in the GAM Assistant.

---

## Local Development

> Never commit `.env.local`, API secrets, or test credentials.

```bash
npm install
npm run dev     # Local Next.js server
npm test        # Automated unit & security guardrail tests
npm run lint    # ESLint checks
npm run build   # Full TypeScript & production build
```

Required environment variables (`.env.local` / Vercel Project Settings):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `MAILJET_FROM_EMAIL`, `MAILJET_FROM_NAME`, `MAILJET_TEST_TO_EMAIL`, `CRON_SECRET`, `M1_INTEGRATION_API_KEY`.
