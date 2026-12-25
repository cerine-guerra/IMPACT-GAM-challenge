import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey, type Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type AdminMetrics = {
  users: {
    total: number
    clients_total: number
    clients_verified: number
    prospects: number
    staff: number
  }
  policies: {
    total: number
    linked: number
    active_source: number
    to_renew_source: number
    suspended_source: number
    cancelled_source: number
  }
  data_quality: {
    active_but_expired: number
    vehicle_on_non_auto: number
    missing_vehicle_on_auto: number
    pack_contract_mismatch: number
  }
  complaints: {
    total: number
    open: number
    treated: number
    avg_handling_hours: number
  }
  pre_declarations: {
    total: number
    documents_total: number
    documents_pending: number
    documents_under_review: number
    documents_approved: number
    documents_rejected: number
  }
  claims: {
    total: number
    active: number
    closed: number
  }
  quotes: {
    total: number
    requested: number
    ready: number
    converted: number
  }
}

const UI: Record<
  Locale,
  {
    adminTag: string
    ticketingTag: string
    complaintsTitle: string
    complaintsStats: (open: number, treated: number) => string
    manage: string
    claimsDocsTag: string
    preDeclTitle: string
    preDeclStats: (total: number, pending: number) => string
    verifyDocs: string
    commercialTag: string
    quotesTitle: string
    quotesStats: (req: number, ready: number, conv: number) => string
    process: string
    interopTag: string
    m1Title: string
    m1Desc: string
    viewJsonSpec: string
    kpiTag: string
    kpiTitle: string
    kpiUsers: string
    kpiUsersSub: (clients: number, prospects: number) => string
    kpiComplaints: string
    kpiComplaintsSub: (open: number, treated: number) => string
    kpiAvgHours: string
    kpiAvgHoursSub: string
    hoursUnit: string
    kpiQuotes: string
    kpiQuotesSub: (req: number, ready: number, conv: number) => string
    kpiPolicies: string
    kpiPoliciesSub: (linked: number) => string
    kpiPreDecl: string
    kpiPreDeclSub: (approved: number, pending: number) => string
    kpiClaims: string
    kpiClaimsSub: (active: number, closed: number) => string
    kpiPwa: string
    kpiPwaStatus: string
    kpiPwaSub: string
    dqTag: string
    dqTitle: string
    dq1Title: string
    dq1Desc: string
    dq2Title: string
    dq2Desc: string
    dq3Title: string
    dq3Desc: string
    dq4Title: string
    dq4Desc: string
    aiTag: string
    aiTitle: string
    ai1Lead: string
    ai1Body: string
    ai2Lead: string
    ai2Body: string
    m1BoxTag: string
    m1BoxTitle: string
    m1SpecDesc: string
    m1SummaryDesc: string
    openSpec: string
    testSummary: string
  }
> = {
  fr: {
    adminTag: 'GAM Assurance · Administration',
    ticketingTag: 'Ticketing',
    complaintsTitle: 'Réclamations',
    complaintsStats: (o, t) => `${o} ouvert(s) · ${t} traité(s)`,
    manage: 'Gérer',
    claimsDocsTag: 'Sinistres & Pièces',
    preDeclTitle: 'Pré-déclarations & Documents',
    preDeclStats: (tot, pen) =>
      `${tot} déclaration(s) · ${pen} pièce(s) en attente`,
    verifyDocs: 'Vérifier les pièces',
    commercialTag: 'Commercial',
    quotesTitle: 'Demandes de devis',
    quotesStats: (r, rd, c) =>
      `${r} demandé(s) · ${rd} prêt(s) · ${c} abouti(s)`,
    process: 'Traiter',
    interopTag: 'Interopérabilité',
    m1Title: 'API Partagée M1 (OpenAPI)',
    m1Desc: 'Contrat JSON M2 ↔ M1 / Call Center / CRM + endpoint métriques.',
    viewJsonSpec: 'Voir le contrat JSON',
    kpiTag: 'Indicateurs de pilotage (temps réel)',
    kpiTitle: 'Activité de l’Espace Client GAM',
    kpiUsers: 'Utilisateurs inscrits',
    kpiUsersSub: (c, p) => `Clients GAM : ${c} · Prospects : ${p}`,
    kpiComplaints: 'Tickets Réclamations',
    kpiComplaintsSub: (o, t) => `Ouverts : ${o} · Traités : ${t}`,
    kpiAvgHours: 'Durée moyenne de traitement',
    kpiAvgHoursSub: 'Calculée sur les réclamations résolues / clôturées',
    hoursUnit: 'h',
    kpiQuotes: 'Entonnoir Devis',
    kpiQuotesSub: (r, rd, c) =>
      `Demandés : ${r} · Prêts : ${rd} · Aboutis : ${c}`,
    kpiPolicies: 'Contrats GAM importés',
    kpiPoliciesSub: (l) => `Associés à un compte : ${l}`,
    kpiPreDecl: 'Pré-déclarations & Pièces',
    kpiPreDeclSub: (a, p) => `Validées : ${a} · En attente : ${p}`,
    kpiClaims: 'Sinistres suivis',
    kpiClaimsSub: (a, c) => `Actifs : ${a} · Clôturés : ${c}`,
    kpiPwa: 'PWA & Télémétrie session',
    kpiPwaStatus: 'Manifeste actif',
    kpiPwaSub:
      'Durée de connexion et compteur d’installations prêts pour branchement analytique validé par GAM.',
    dqTag: 'Contrôle qualité de la base GAM (150 contrats)',
    dqTitle: 'Anomalies détectées sans altération des données sources',
    dq1Title: 'Statut source « Actif » mais date expirée',
    dq1Desc: 'Corrigé dynamiquement côté client en « Expiré ».',
    dq2Title: 'Données véhicule sur contrat non-Automobile',
    dq2Desc: 'Filtrées automatiquement du Carnet d’entretien.',
    dq3Title: 'Contrats Automobile sans immatriculation',
    dq3Desc: 'Signalé pour complétion agence.',
    dq4Title: 'Incohérences Pack / Branche',
    dq4Desc: 'Ex. Pack Collision / Tous Risques sur Habitation ou Voyage.',
    aiTag: 'Rôle défini pour l’IA · Conformité lois 18-07 & 25-11',
    aiTitle: 'Passerelle IA privée & feuille de route Vision (CNN)',
    ai1Lead: '1. Actif aujourd’hui — Assistant GAM :',
    ai1Body:
      'widget client connecté à /api/assistant avec masquage automatique des PII (e-mail, téléphone, numéro de police, immatriculation) et réponses sourcées sur les procédures GAM (sans décision tarifaire ni juridique autonome).',
    ai2Lead: '2. Feuille de route proposée — Analyse visuelle CNN :',
    ai2Body:
      'classification de gravité sur photos multi-angles lors de la pré-déclaration pour prioriser les dossiers sévères auprès des experts GAM (soumis à approbation et jeu de données anonymisé GAM).',
    m1BoxTag: 'API Partagée M2 ↔ M1 / Call Center / CRM',
    m1BoxTitle: 'Endpoints d’interopérabilité prêts',
    m1SpecDesc:
      'Contrat OpenAPI 3.1 complet (schémas, sécurité, webhooks pré-déclaration / devis / sync Excel).',
    m1SummaryDesc:
      'Indicateurs agrégés protégés par rôle staff ou en-tête x-gam-integration-key.',
    openSpec: 'Ouvrir OpenAPI Spec',
    testSummary: 'Tester /api/v1/m1/summary',
  },
  en: {
    adminTag: 'GAM Assurance · Administration',
    ticketingTag: 'Ticketing',
    complaintsTitle: 'Complaints',
    complaintsStats: (o, t) => `${o} open · ${t} resolved`,
    manage: 'Manage',
    claimsDocsTag: 'Claims & Documents',
    preDeclTitle: 'Pre-declarations & Documents',
    preDeclStats: (tot, pen) =>
      `${tot} declaration(s) · ${pen} pending document(s)`,
    verifyDocs: 'Review documents',
    commercialTag: 'Sales & Underwriting',
    quotesTitle: 'Quote requests',
    quotesStats: (r, rd, c) =>
      `${r} requested · ${rd} ready · ${c} converted`,
    process: 'Process',
    interopTag: 'Interoperability',
    m1Title: 'Shared M1 API (OpenAPI)',
    m1Desc: 'M2 ↔ M1 / Call Center / CRM JSON contract + metrics endpoint.',
    viewJsonSpec: 'View JSON spec',
    kpiTag: 'Real-time management KPIs',
    kpiTitle: 'GAM Customer Portal Activity',
    kpiUsers: 'Registered users',
    kpiUsersSub: (c, p) => `GAM Clients: ${c} · Prospects: ${p}`,
    kpiComplaints: 'Complaint Tickets',
    kpiComplaintsSub: (o, t) => `Open: ${o} · Treated: ${t}`,
    kpiAvgHours: 'Average handling time',
    kpiAvgHoursSub: 'Computed over resolved and closed complaints',
    hoursUnit: 'h',
    kpiQuotes: 'Quote Funnel',
    kpiQuotesSub: (r, rd, c) =>
      `Requested: ${r} · Ready: ${rd} · Converted: ${c}`,
    kpiPolicies: 'Imported GAM Policies',
    kpiPoliciesSub: (l) => `Linked to an account: ${l}`,
    kpiPreDecl: 'Pre-declarations & Docs',
    kpiPreDeclSub: (a, p) => `Approved: ${a} · Pending: ${p}`,
    kpiClaims: 'Tracked Claims',
    kpiClaimsSub: (a, c) => `Active: ${a} · Closed: ${c}`,
    kpiPwa: 'PWA & Session Telemetry',
    kpiPwaStatus: 'Manifest active',
    kpiPwaSub:
      'Session duration and install counter ready for GAM-approved analytics integration.',
    dqTag: 'GAM Dataset Data Quality Audit (150 policies)',
    dqTitle: 'Anomalies detected without modifying source records',
    dq1Title: 'Source status "Active" with expired date',
    dq1Desc: 'Dynamically normalized on client view to "Expired".',
    dq2Title: 'Vehicle data on non-Auto policies',
    dq2Desc: 'Automatically filtered out of the Vehicle Logbook.',
    dq3Title: 'Auto policies missing license plate',
    dq3Desc: 'Flagged for agency completion.',
    dq4Title: 'Plan / Line-of-business mismatches',
    dq4Desc: 'E.g. Collision / All-Risks plan on Home or Travel policy.',
    aiTag: 'Defined AI Role · Laws 18-07 & 25-11 Compliant',
    aiTitle: 'Private AI Gateway & Vision (CNN) Roadmap',
    ai1Lead: '1. Live today — GAM Assistant:',
    ai1Body:
      'customer widget connected to /api/assistant with automatic PII redaction (email, phone, policy number, license plate) and sourced GAM procedural answers (no autonomous pricing or legal decisions).',
    ai2Lead: '2. Proposed roadmap — CNN visual assessment:',
    ai2Body:
      'multi-angle damage severity scoring on pre-declaration photos to prioritize severe claims for GAM adjusters (subject to GAM approval and anonymized training data).',
    m1BoxTag: 'Shared API M2 ↔ M1 / Call Center / CRM',
    m1BoxTitle: 'Interoperability endpoints ready',
    m1SpecDesc:
      'Full OpenAPI 3.1 contract (schemas, security, pre-declaration / quote / Excel sync webhooks).',
    m1SummaryDesc:
      'Aggregated metrics secured by staff role or x-gam-integration-key header.',
    openSpec: 'Open OpenAPI Spec',
    testSummary: 'Test /api/v1/m1/summary',
  },
  ar: {
    adminTag: 'GAM للتأمين · الإدارة',
    ticketingTag: 'التذاكر',
    complaintsTitle: 'الشكاوى',
    complaintsStats: (o, t) => `${o} مفتوحة · ${t} معالجة`,
    manage: 'إدارة',
    claimsDocsTag: 'الحوادث والوثائق',
    preDeclTitle: 'التصريحات المسبقة والوثائق',
    preDeclStats: (tot, pen) =>
      `${tot} تصريح(ات) · ${pen} وثيقة قيد الانتظار`,
    verifyDocs: 'مراجعة الوثائق',
    commercialTag: 'تجاري',
    quotesTitle: 'طلبات عروض الأسعار',
    quotesStats: (r, rd, c) =>
      `${r} مطلوب · ${rd} جاهز · ${c} مكتتب`,
    process: 'معالجة',
    interopTag: 'التكامل البرمجي',
    m1Title: 'واجهة API المشتركة M1 (OpenAPI)',
    m1Desc: 'عقد JSON بين M2 و M1 / مركز الاتصال / CRM ونقطة المؤشرات.',
    viewJsonSpec: 'عرض عقد JSON',
    kpiTag: 'مؤشرات القيادة الفورية',
    kpiTitle: 'نشاط فضاء زبائن GAM',
    kpiUsers: 'المستخدمون المسجلون',
    kpiUsersSub: (c, p) => `زبائن GAM: ${c} · المهتمون: ${p}`,
    kpiComplaints: 'تذاكر الشكاوى',
    kpiComplaintsSub: (o, t) => `مفتوحة: ${o} · معالجة: ${t}`,
    kpiAvgHours: 'متوسط مدة المعالجة',
    kpiAvgHoursSub: 'محسوبة على الشكاوى المحلولة والمغلقة',
    hoursUnit: 'سا',
    kpiQuotes: 'مسار عروض الأسعار',
    kpiQuotesSub: (r, rd, c) => `مطلوب: ${r} · جاهز: ${rd} · مكتتب: ${c}`,
    kpiPolicies: 'عقود GAM المستوردة',
    kpiPoliciesSub: (l) => `مرتبطة بحساب: ${l}`,
    kpiPreDecl: 'التصريحات المسبقة والوثائق',
    kpiPreDeclSub: (a, p) => `معتمدة: ${a} · قيد الانتظار: ${p}`,
    kpiClaims: 'الحوادث المتابَعة',
    kpiClaimsSub: (a, c) => `نشطة: ${a} · مغلقة: ${c}`,
    kpiPwa: 'تطبيق PWA وقياسات الجلسة',
    kpiPwaStatus: 'البيان مفعّل',
    kpiPwaSub:
      'مدة الاتصال وعداد التثبيت جاهزان للربط مع أداة التحليلات المعتمدة من GAM.',
    dqTag: 'مراقبة جودة قاعدة بيانات GAM (150 عقداً)',
    dqTitle: 'شذوذات مكتشفة دون تعديل البيانات المصدرية',
    dq1Title: 'حالة مصدرية «نشط» لكن التاريخ منتهي',
    dq1Desc: 'يُصحح تلقائياً في واجهة الزبون إلى «منتهي الصلاحية».',
    dq2Title: 'بيانات مركبة على عقد غير سيارات',
    dq2Desc: 'تُستبعد تلقائياً من دفتر صيانة المركبة.',
    dq3Title: 'عقود سيارات بدون رقم تسجيل',
    dq3Desc: 'مؤشر عليها للاستكمال لدى الوكالة.',
    dq4Title: 'تعارض الباقة / الفرع',
    dq4Desc: 'مثال: باقة اصطدام / كل الأخطار على عقد سكن أو سفر.',
    aiTag: 'دور الذكاء الاصطناعي · متوافق مع القانونين 18-07 و 25-11',
    aiTitle: 'بوابة الذكاء الاصطناعي الخاصة وخارطة طريق الرؤية (CNN)',
    ai1Lead: '1. مفعّل اليوم — مساعد GAM:',
    ai1Body:
      'أداة للزبائن متصلة بـ /api/assistant مع إخفاء تلقائي للبيانات الشخصية (البريد، الهاتف، رقم العقد، رقم التسجيل) وإجابات موثّقة حول إجراءات GAM (دون قرارات تسعير أو قرارات قانونية مستقلة).',
    ai2Lead: '2. خارطة الطريق المقترحة — التحليل البصري CNN:',
    ai2Body:
      'تصنيف خطورة الأضرار من صور متعددة الزوايا عند التصريح المسبق لتحديد الأولوية لدى خبراء GAM (رهن موافقة GAM وبيانات مجهّلة الهوية).',
    m1BoxTag: 'واجهة API المشتركة M2 ↔ M1 / مركز الاتصال / CRM',
    m1BoxTitle: 'نقاط التكامل جاهزة',
    m1SpecDesc:
      'عقد OpenAPI 3.1 كامل (المخططات، الأمان، وروابط التصريح المسبق وعروض الأسعار والمزامنة).',
    m1SummaryDesc:
      'مؤشرات مجمّعة محمية بصلاحية الموظف أو الترويسة x-gam-integration-key.',
    openSpec: 'فتح مواصفة OpenAPI',
    testSummary: 'اختبار /api/v1/m1/summary',
  },
}

async function logout() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function StaffDashboardPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)
  const ui = UI[locale]

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: isStaff, error: roleError } = await supabase.rpc('is_staff')

  if (roleError || !isStaff) {
    redirect('/dashboard')
  }

  const { data: metricsData } = await supabase.rpc('get_admin_dashboard_metrics')
  const metrics = metricsData as AdminMetrics | null

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
              GAM
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                {ui.adminTag}
              </p>
              <h1 className="text-lg font-bold text-[#174B2D] sm:text-xl">
                {t('staff.title')}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />
            <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#176B3A]">
              {t('staff.authorized')}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="min-h-[36px] border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 sm:text-sm"
              >
                {t('nav.logout')}
              </button>
            </form>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-6 py-10">
        <section>
          <h2 className="text-lg font-bold text-[#174B2D]">
            {t('staff.modules')}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/staff/complaints"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                {ui.ticketingTag}
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                {ui.complaintsTitle}
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {ui.complaintsStats(
                  metrics?.complaints.open ?? 0,
                  metrics?.complaints.treated ?? 0
                )}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.manage}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <Link
              href="/staff/pre-declarations"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                {ui.claimsDocsTag}
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                {ui.preDeclTitle}
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {ui.preDeclStats(
                  metrics?.pre_declarations.total ?? 0,
                  metrics?.pre_declarations.documents_pending ?? 0
                )}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.verifyDocs}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <Link
              href="/staff/quotes"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                {ui.commercialTag}
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                {ui.quotesTitle}
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {ui.quotesStats(
                  metrics?.quotes.requested ?? 0,
                  metrics?.quotes.ready ?? 0,
                  metrics?.quotes.converted ?? 0
                )}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.process}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <a
              href="/api/v1/m1/spec"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                {ui.interopTag}
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">{ui.m1Title}</h3>
              <p className="mt-1 text-xs text-[#718075]">{ui.m1Desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.viewJsonSpec}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>
        </section>

        {metrics && (
          <section>
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                {ui.kpiTag}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
                {ui.kpiTitle}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiUsers}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.users.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiUsersSub(
                    metrics.users.clients_verified,
                    metrics.users.prospects
                  )}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiComplaints}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.complaints.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiComplaintsSub(
                    metrics.complaints.open,
                    metrics.complaints.treated
                  )}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiAvgHours}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.complaints.avg_handling_hours} {ui.hoursUnit}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiAvgHoursSub}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiQuotes}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.quotes.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiQuotesSub(
                    metrics.quotes.requested,
                    metrics.quotes.ready,
                    metrics.quotes.converted
                  )}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiPolicies}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.policies.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiPoliciesSub(metrics.policies.linked)}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiPreDecl}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.pre_declarations.total} /{' '}
                  {metrics.pre_declarations.documents_total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiPreDeclSub(
                    metrics.pre_declarations.documents_approved,
                    metrics.pre_declarations.documents_pending
                  )}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiClaims}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.claims.active}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiClaimsSub(metrics.claims.active, metrics.claims.closed)}
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  {ui.kpiPwa}
                </p>
                <p className="mt-2 text-lg font-bold text-[#174B2D]">
                  {ui.kpiPwaStatus}
                </p>
                <p className="mt-2 text-xs text-[#718075]">{ui.kpiPwaSub}</p>
              </div>
            </div>
          </section>
        )}

        {metrics && (
          <section className="border border-[#DCE4DC] bg-white p-6">
            <div className="border-b border-[#E5EBE5] pb-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                {ui.dqTag}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
                {ui.dqTitle}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.active_but_expired}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  {ui.dq1Title}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">{ui.dq1Desc}</p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.vehicle_on_non_auto}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  {ui.dq2Title}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">{ui.dq2Desc}</p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.missing_vehicle_on_auto}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  {ui.dq3Title}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">{ui.dq3Desc}</p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.pack_contract_mismatch}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  {ui.dq4Title}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">{ui.dq4Desc}</p>
              </div>
            </div>
          </section>
        )}

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {ui.aiTag}
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#174B2D]">
              {ui.aiTitle}
            </h2>
            <ul className="mt-4 space-y-2 text-xs leading-6 text-[#59685E]">
              <li>
                <strong>{ui.ai1Lead}</strong> {ui.ai1Body}
              </li>
              <li>
                <strong>{ui.ai2Lead}</strong> {ui.ai2Body}
              </li>
            </ul>
          </div>

          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {ui.m1BoxTag}
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#174B2D]">
              {ui.m1BoxTitle}
            </h2>
            <ul className="mt-4 space-y-2 text-xs leading-6 text-[#59685E]">
              <li>
                <code dir="ltr">GET /api/v1/m1/spec</code> — {ui.m1SpecDesc}
              </li>
              <li>
                <code dir="ltr">GET /api/v1/m1/summary</code> —{' '}
                {ui.m1SummaryDesc}
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="/api/v1/m1/spec"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[#176B3A] px-3.5 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
              >
                <span>{ui.openSpec}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="/api/v1/m1/summary"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
              >
                <span>{ui.testSummary}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
