# Impact GAM — Espace Client Web Intelligent (M2)

> **GAM Assurance × Crearena — IMPACT Buildathon**  
> Multilingual (**French · English · Arabic RTL**), mobile-first web customer portal & staff administration suite for **GAM Assurance**.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage, RLS, RPC) · Mailjet · PWA

---

## Overview

Impact GAM delivers a unified, secure self-service portal for **GAM Assurance** policyholders and prospects alongside an operational back-office for GAM staff:

- **Strict Role & Account Isolation:** Prospects see only quote simulation and useful/agency tools; verified GAM clients see exclusively their own linked policies, claims, pre-declarations, complaints, and vehicle logbooks; staff access operational administration routes only.
- **Multilingual & RTL Ready:** Instant **FR / EN / AR** switching with full right-to-left layout (`dir="rtl"`), logical CSS, localized API responses, localized tab titles, and preserved form/chat state.
- **Installable Mobile PWA:** Standalone web manifest, custom GAM app icons (`192×192`, `512×512`, `apple-touch-icon`), service worker with safe `/offline` fallback, browser notification opt-in prompt, and home-screen install prompt.

---

## Feature Matrix

### Customer & Prospect Portal (`/dashboard`)
| Module | Route | Highlights |
|---|---|---|
| **Authentication & Onboarding** | `/login`, `/register` | 6-digit email OTP + password login, Client vs. Prospect flows, rate-limited exclusive policy verification (`verify_and_link_policy`), resumable incomplete registration, server-controlled legal acknowledgement (`record_legal_acknowledgement`). |
| **Dashboard & Policies** | `/dashboard` | Multi-policy cards (policyholder name, branch, pack, agency, vehicle, premium), `Africa/Algiers` expiry countdowns, 10-day warnings, *Add Another Policy*, and online **renewal requests** (`submit_renewal_request`). |
| **Claims & Pre-Declarations** | `/dashboard/claims`, `/dashboard/claims/new`, `/dashboard/claims/[id]` | Active claims with vertical status timeline (closed claims excluded), accident pre-declaration with policy date-range checks, GPS detection, offline draft auto-save, 6-working-day agency reminder, private document uploads, and expected-document status checklist (`À fournir`, `En attente`, `En cours de vérification`, `Validé`, `Refusé`). |
| **Complaints & Ticketing** | `/dashboard/complaints`, `/dashboard/complaints/new`, `/dashboard/complaints/[id]` | New (`#GAM-XXXXXX`) & existing ticket flows, customer/staff thread, private attachments (PDF/JPG/PNG/WEBP, 10 MB max) via signed URLs, closed-ticket reply lock, idempotent Mailjet confirmations. |
| **Quote Studio (`Mes devis`)** | `/dashboard/quotes` | Budget-first 3-pack comparator, quote submission, **cancel** (`cancel_my_quote`) & **delete** (`delete_my_quote`) own quotes, printable/PDF quote summary, and status tracking. |
| **Vehicle Logbook** | `/dashboard/vehicle` | Automobile policies only — oil change interval tracker, tires, air filter, and 15-day technical inspection alerts. |
| **Agencies, Assistance & FAQ** | `/dashboard/agencies` | Wilaya/commune search & GPS nearest-agency finder, 1-tap roadside assistance, AUTOQUAL partner card, 4-trade home assistance, Algeria emergency numbers, and GAM FAQ. |
| **Notifications & Assistant** | Global Portal | In-app notification bell with per-category email preferences, browser notification & PWA install pop-ups, and multilingual **GAM Assistant** with PII redaction, payout/off-topic guardrails, and **New chat** reset. |

### Staff Administration Portal (`/staff`)
| Module | Route | Highlights |
|---|---|---|
| **Operations KPIs** | `/staff` | Real-time metrics with period filter (`All / 7d / 30d / 90d`) and visual quote conversion funnel. |
| **Complaints Desk** | `/staff/complaints`, `/staff/complaints/[id]` | Live search, status/category/assignee filters, 1-click ticket assignment (`staff_assign_complaint`), replies, status updates, and GAM attachment uploads. |
| **Document Review** | `/staff/pre-declarations` | Inspect signed customer uploads and update status (`pending`, `under_review`, `approved`, `rejected`) with notes. |
| **Quotes & Renewals** | `/staff/quotes`, `/staff/renewals` | Update quote & renewal statuses, trigger in-app notifications and idempotent quote-ready emails. |
| **Policy Sync Hub** | `/staff/sync` | Admin CSV policy import with schema validation, anomaly detection, diff preview, transactional apply, and 1-click rollback. |
| **Staff Audit Log** | `/staff/audit` | Chronological log of privileged staff actions (`staff_audit_logs`). |

### Interoperability & Scheduled Jobs
- `GET /api/v1/m1/spec` — OpenAPI 3.1 contract for M1 / Call Center / CRM integration.
- `GET /api/v1/m1/summary` — Secured KPI summary endpoint (staff session or `x-gam-integration-key`).
- `GET /api/cron/reminders` — Daily Vercel Cron (`0 8 * * *` via `vercel.json`, secured by `CRON_SECRET` or staff session) executing idempotent 10-day policy expiry and 15-day technical inspection reminders (`Africa/Algiers` timezone).

---

## Project Structure

```text
app/
  page.tsx                        # Multilingual landing page
  login/ & register/              # Auth (OTP + password) & onboarding wizard
  offline/                        # Safe PWA offline fallback
  manifest.ts                     # Standalone PWA manifest
  dashboard/                      # Client & prospect portal (claims, complaints, quotes, vehicle, agencies)
  staff/                          # Staff portal (KPIs, complaints, pre-declarations, quotes, renewals, sync, audit)
  api/                            # Assistant, email notifications, quote emails, cron reminders, M1 OpenAPI/summary
components/                       # Shared UI (PortalHeader, LanguageSwitcher, NotificationBell, EngagementPrompts, AssistantGamWidget, etc.)
lib/                              # Supabase clients/proxy, i18n, translations (FR/EN/AR), GAM data/assistant, API security
public/                           # PWA service worker (sw.js), PNG app icons, statutory reference PDFs
tests/                            # Automated unit test suite (node:test)
```

---

## Local Development Setup

> **Security:** Never commit `.env.local`, Supabase secret keys, SMTP/Mailjet credentials, or real customer data.

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env.local`:**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=<your-supabase-project-url>
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-supabase-anon-key>
   SUPABASE_SECRET_KEY=<your-supabase-service-role-key>
   MAILJET_API_KEY=<your-mailjet-api-key>
   MAILJET_SECRET_KEY=<your-mailjet-secret-key>
   MAILJET_FROM_EMAIL=<verified-sender-email>
   MAILJET_FROM_NAME=GAM Assurance
   MAILJET_TEST_TO_EMAIL=<agency-test-recipient>
   CRON_SECRET=<random-secret-for-vercel-cron>
   M1_INTEGRATION_API_KEY=<optional-m1-server-key>
   ```
3. **Run & verify locally:**
   ```bash
   npm run dev     # Start Next.js dev server
   npm test        # Run automated unit tests
   npm run lint    # Run ESLint
   npm run build   # Run full TypeScript + production build
   ```

---

## Security & Privacy Highlights

- **Row Level Security (RLS):** Enabled across all customer tables; direct policy table reads are blocked and routed through owner-scoped `SECURITY DEFINER` RPCs with explicit `SET search_path`.
- **Exclusive Policy Ownership:** `UNIQUE (policy_id)` on `user_policy_links` prevents claiming another customer's policy; `policy_verification_attempts` enforces brute-force rate limiting.
- **Route & API Protection:** `lib/supabase/proxy.ts` immediately redirects unauthenticated users to `/login` and non-staff users attempting `/staff/*` to `/dashboard` (`HTTP 307`). API routes enforce same-origin checks, per-user rate limits, and idempotent Mailjet dispatch with retry/backoff (`email_dispatch_logs`).
- **Private Storage:** `complaint-attachments` and `pre-declaration-documents` buckets are private and served exclusively via short-lived signed URLs.

---

## Deployment & Rollback (Vercel)

- Pushes to `main` automatically trigger a production deployment on Vercel; feature branches generate isolated preview deployments.
- Environment variables are configured exclusively in Vercel Project Settings.
- Supabase Auth **Site URL** and **Redirect URLs** must include the deployed Vercel domain(s).
- Rollbacks can be executed immediately from the Vercel Deployments dashboard (`Promote / Rollback`), and policy CSV imports can be reverted transactionally from `/staff/sync`.

---

## External Dependencies & Roadmap (Week 4)

- **Pending GAM Official Inputs:** Approved Terms & Privacy PDFs (replacing statutory reference PDFs `law-18-07.pdf` & `law-25-11.pdf`), official tariff & document checklists, verified agency/assistance directory, official email sending domain (SPF/DKIM/DMARC), and live M1/CRM/WhatsApp credentials.
- **Week 4 Planned AI Integration:** In-house CNN vehicle damage severity assessment model (advisory, human-in-the-loop, pending GAM approval and anonymized multi-angle damage dataset).
