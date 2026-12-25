# Impact GAM — Intelligent Customer Portal (M2)

> **GAM Assurance × Crearena — IMPACT Buildathon**  
> Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage, RLS, RPC) · Mailjet · PWA

Impact GAM is a multilingual (**French, English, Arabic with full RTL**), mobile-first web customer portal and staff administration suite for **GAM Assurance**.

---

## Key Features

### Customer & Prospect Portal (`/dashboard`)
- **Authentication & Verification (`/login`, `/register`):** 6-digit email OTP and password login, separate **Client** vs. **Prospect** registration paths, policy verification with rate limiting and exclusive ownership (`verify_and_link_policy`), resumable incomplete registration, and controlled server-side legal acknowledgement (`record_legal_acknowledgement`).
- **Policies & Renewals (`/dashboard`):** Multi-policy cards with policyholder name, branch, pack, vehicle details, `Africa/Algiers` expiry countdowns, 10-day expiration alerts, *Add Another Policy*, and real **online renewal requests** (`submit_renewal_request`).
- **Claims & Pre-Declarations (`/dashboard/claims`, `/dashboard/claims/new`):** Active claims with vertical status history timeline (closed claims filtered out), accident pre-declaration with date validation, GPS detection, offline draft auto-save, 6-working-day agency reminder, private document uploads (`pre-declaration-documents` bucket), and expected-document status checklist (`À fournir`, `En attente`, `En cours de vérification`, `Validé`, `Refusé`).
- **Complaints Ticketing (`/dashboard/complaints`):** New (`#GAM-XXXXXX`) & existing ticket flows, customer/staff messaging, private attachment uploads/downloads (`complaint-attachments`), closed-ticket protection, and idempotent Mailjet email notifications.
- **Budget-First Quote Studio (`/dashboard/quotes`):** Transparent 3-pack budget comparator, quote request submission, **cancel** and **delete** own quote requests, printable/PDF quote receipt, and staff quote status tracking.
- **Vehicle Maintenance Logbook (`/dashboard/vehicle`):** Exclusive to Automobile policies — oil change interval tracking, tire/air filter logs, and 15-day technical inspection alerts.
- **Agencies, Assistance & Useful (`/dashboard/agencies`):** Wilaya/commune search & GPS nearest-agency finder, roadside assistance, AUTOQUAL partner details, 4-trade home assistance, Algeria emergency numbers, and GAM FAQ.
- **Notifications & PWA:** Persistent in-app notification center with per-category email preferences, browser notification opt-in pop-up, home-screen PWA install pop-up, custom PNG app icons, and offline fallback (`/offline`).
- **GAM Assistant Widget:** Multilingual (FR/EN/AR) procedural guidance with automatic PII redaction (email, phone, policy number, license plate, ticket reference), payout/off-topic escalation guardrails, and a **New chat** reset button with common questions.

### Staff Administration Portal (`/staff`)
- **Operations Dashboard (`/staff`):** Real-time KPIs with period filter (`All / 7d / 30d / 90d`) and quote conversion funnel.
- **Complaints Desk (`/staff/complaints`):** Live search, status/category/assignee filters, 1-click ticket assignment (`staff_assign_complaint`), replies, status updates, and GAM document attachments.
- **Document Verification (`/staff/pre-declarations`):** Review customer uploads and update status (`pending`, `under_review`, `approved`, `rejected`) with customer notes.
- **Quotes & Renewals (`/staff/quotes`, `/staff/renewals`):** Update statuses, notify customers (in-app + idempotent quote-ready email).
- **Policy Sync Hub (`/staff/sync`):** Admin CSV policy import with schema validation, anomaly detection, preview confirmation, transactional upsert, and 1-click rollback.
- **Audit Log (`/staff/audit`):** Chronological trail of staff actions.

### Interoperability & Scheduled Automation (Under the Hood)
- `GET /api/v1/m1/spec` — OpenAPI 3.1 contract for M1 / Call Center / CRM integration.
- `GET /api/v1/m1/summary` — Secured KPI summary (staff session or `x-gam-integration-key`).
- `GET /api/cron/reminders` — Daily Vercel Cron (`0 8 * * *` via `vercel.json`, secured by `CRON_SECRET` or staff session) executing idempotent 10-day policy expiry and 15-day technical inspection reminders (`Africa/Algiers` timezone).

---

## Local Setup (No Secrets Committed)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` (never commit):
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
3. Run development server, unit tests, lint, or production build:
   ```bash
   npm run dev
   npm test
   npm run lint
   npm run build
   ```

---

## Security Architecture
- **Database Isolation:** Row Level Security (RLS) enabled across all user tables, exclusive `UNIQUE (policy_id)` on `user_policy_links`, rate-limited `verify_and_link_policy()`, and least-privilege `SECURITY DEFINER` RPCs with explicit `SET search_path`.
- **Private Storage:** Both `complaint-attachments` and `pre-declaration-documents` are private buckets served via short-lived signed URLs after ownership/staff authorization.
- **API Protections:** Same-origin verification, per-user sliding-window rate limits, idempotent Mailjet dispatch with retry/backoff and audit logging (`email_dispatch_logs`).

---

## Scope & Dependencies Pending GAM Approval
- Official GAM Terms & Conditions and Privacy Notice PDFs (replacing statutory reference PDFs `law-18-07.pdf` & `law-25-11.pdf`).
- Official tariff tables, product/document checklists, verified agency directory/phone numbers, and official email sending domain (SPF/DKIM/DMARC).
- Live M1 / CRM / Call Center / WhatsApp Business credentials.
- **Week 4 Planned Evolution:** In-house CNN vehicle damage severity assessment model (advisory, human-in-the-loop, pending GAM approval and anonymized dataset).
