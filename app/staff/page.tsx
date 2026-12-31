import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import {
  ArrowRight,
  Calculator,
  ClipboardList,
  Database,
  FileWarning,
  History,
  MessageSquare,
  RefreshCw,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, tKey, type Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type AdminMetrics = {
  generated_at: string
  period_days: number | null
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
  renewals?: {
    total: number
    open: number
    completed: number
  }
}

const UI: Record<
  Locale,
  {
    adminTag: string
    periodAll: string
    period7: string
    period30: string
    period90: string
    updatedAt: (d: string) => string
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
    renewalsTag: string
    renewalsTitle: string
    renewalsStats: (open: number, done: number) => string
    reviewRenewals: string
    syncTag: string
    syncTitle: string
    syncDesc: string
    openSync: string
    auditTag: string
    auditTitle: string
    auditDesc: string
    openAudit: string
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
    kpiRenewals: string
    kpiRenewalsSub: (open: number, done: number) => string
    funnelTag: string
    funnelTitle: string
    funnelRequested: string
    funnelReady: string
    funnelConverted: string
  }
> = {
  fr: {
    adminTag: 'GAM Assurance · Administration',
    periodAll: 'Tout',
    period7: '7 jours',
    period30: '30 jours',
    period90: '90 jours',
    updatedAt: (d) => `Mis à jour : ${d}`,
    ticketingTag: 'Relation client',
    complaintsTitle: 'Réclamations',
    complaintsStats: (o, t) => `${o} ouvert(s) · ${t} traité(s)`,
    manage: 'Gérer',
    claimsDocsTag: 'Sinistres & Pièces',
    preDeclTitle: 'Sinistres',
    preDeclStats: (tot, pen) =>
      `${tot} déclaration(s) · ${pen} pièce(s) en attente`,
    verifyDocs: 'Vérifier les pièces',
    commercialTag: 'Commercial',
    quotesTitle: 'Demandes de devis',
    quotesStats: (r, rd, c) =>
      `${r} demandé(s) · ${rd} prêt(s) · ${c} souscrit(s)`,
    process: 'Traiter',
    renewalsTag: 'Portefeuille',
    renewalsTitle: 'Demandes de renouvellement',
    renewalsStats: (o, d) => `${o} en attente · ${d} finalisé(s)`,
    reviewRenewals: 'Traiter les demandes',
    syncTag: 'Base contrats',
    syncTitle: 'Synchronisation Contrats',
    syncDesc:
      'Importez des mises à jour CSV/Excel avec contrôle qualité et annulation sécurisée.',
    openSync: 'Ouvrir l’import',
    auditTag: 'Traçabilité',
    auditTitle: 'Journal d’audit',
    auditDesc:
      'Historique complet des actions réalisées par les conseillers et administrateurs.',
    openAudit: 'Consulter le journal',
    kpiTag: 'Indicateurs de pilotage',
    kpiTitle: 'Activité de l’Espace Client GAM',
    kpiUsers: 'Comptes utilisateurs',
    kpiUsersSub: (c, p) => `Clients vérifiés : ${c} · Prospects : ${p}`,
    kpiComplaints: 'Tickets Réclamations',
    kpiComplaintsSub: (o, t) => `Ouverts : ${o} · Traités : ${t}`,
    kpiAvgHours: 'Durée moyenne de traitement',
    kpiAvgHoursSub: 'Réclamations résolues et clôturées',
    hoursUnit: 'h',
    kpiQuotes: 'Demandes de devis',
    kpiQuotesSub: (r, rd, c) =>
      `Demandés : ${r} · Prêts : ${rd} · Souscrits : ${c}`,
    kpiPolicies: 'Contrats GAM',
    kpiPoliciesSub: (l) => `Associés à un compte client : ${l}`,
    kpiPreDecl: 'Pré-déclarations & Pièces',
    kpiPreDeclSub: (a, p) => `Validées : ${a} · En attente : ${p}`,
    kpiClaims: 'Sinistres actifs',
    kpiClaimsSub: (a, c) => `En cours : ${a} · Clôturés : ${c}`,
    kpiRenewals: 'Renouvellements',
    kpiRenewalsSub: (o, d) => `En cours : ${o} · Finalisés : ${d}`,
    funnelTag: 'Performance commerciale',
    funnelTitle: 'Entonnoir de conversion des devis',
    funnelRequested: 'Total demandes reçues',
    funnelReady: 'Devis transmis au client',
    funnelConverted: 'Contrats souscrits',
  },
  en: {
    adminTag: 'GAM Assurance · Administration',
    periodAll: 'All time',
    period7: '7 days',
    period30: '30 days',
    period90: '90 days',
    updatedAt: (d) => `Updated: ${d}`,
    ticketingTag: 'Customer Care',
    complaintsTitle: 'Complaints',
    complaintsStats: (o, t) => `${o} open · ${t} treated`,
    manage: 'Manage',
    claimsDocsTag: 'Claims & Docs',
    preDeclTitle: 'Claims',
    preDeclStats: (tot, pen) =>
      `${tot} declaration(s) · ${pen} pending document(s)`,
    verifyDocs: 'Review documents',
    commercialTag: 'Sales',
    quotesTitle: 'Quote requests',
    quotesStats: (r, rd, c) =>
      `${r} requested · ${rd} ready · ${c} subscribed`,
    process: 'Process',
    renewalsTag: 'Portfolio',
    renewalsTitle: 'Renewal requests',
    renewalsStats: (o, d) => `${o} pending · ${d} completed`,
    reviewRenewals: 'Manage renewals',
    syncTag: 'Policy Catalog',
    syncTitle: 'Policy Sync Hub',
    syncDesc:
      'Import CSV/Excel policy updates with validation preview and one-click rollback.',
    openSync: 'Open sync hub',
    auditTag: 'Compliance',
    auditTitle: 'Audit log',
    auditDesc:
      'Chronological record of actions performed by GAM staff and administrators.',
    openAudit: 'View audit log',
    kpiTag: 'Operations KPIs',
    kpiTitle: 'GAM Customer Portal Activity',
    kpiUsers: 'User accounts',
    kpiUsersSub: (c, p) => `Verified clients: ${c} · Prospects: ${p}`,
    kpiComplaints: 'Complaint Tickets',
    kpiComplaintsSub: (o, t) => `Open: ${o} · Treated: ${t}`,
    kpiAvgHours: 'Avg. resolution time',
    kpiAvgHoursSub: 'Resolved & closed complaints',
    hoursUnit: 'h',
    kpiQuotes: 'Quote requests',
    kpiQuotesSub: (r, rd, c) =>
      `Requested: ${r} · Ready: ${rd} · Subscribed: ${c}`,
    kpiPolicies: 'GAM Policies',
    kpiPoliciesSub: (l) => `Linked to a client account: ${l}`,
    kpiPreDecl: 'Pre-declarations & Docs',
    kpiPreDeclSub: (a, p) => `Approved: ${a} · Pending: ${p}`,
    kpiClaims: 'Active claims',
    kpiClaimsSub: (a, c) => `Active: ${a} · Closed: ${c}`,
    kpiRenewals: 'Renewals',
    kpiRenewalsSub: (o, d) => `In progress: ${o} · Completed: ${d}`,
    funnelTag: 'Sales performance',
    funnelTitle: 'Quote conversion funnel',
    funnelRequested: 'Total requests received',
    funnelReady: 'Quotes sent to customers',
    funnelConverted: 'Policies subscribed',
  },
  ar: {
    adminTag: 'GAM للتأمين · الإدارة',
    periodAll: 'الكل',
    period7: '7 أيام',
    period30: '30 يوماً',
    period90: '90 يوماً',
    updatedAt: (d) => `آخر تحديث: ${d}`,
    ticketingTag: 'علاقة الزبائن',
    complaintsTitle: 'الشكاوى',
    complaintsStats: (o, t) => `${o} مفتوحة · ${t} معالجة`,
    manage: 'إدارة',
    claimsDocsTag: 'الحوادث والوثائق',
    preDeclTitle: 'الحوادث',
    preDeclStats: (tot, pen) =>
      `${tot} تصريح(ات) · ${pen} وثيقة قيد الانتظار`,
    verifyDocs: 'مراجعة الوثائق',
    commercialTag: 'تجاري',
    quotesTitle: 'طلبات عروض الأسعار',
    quotesStats: (r, rd, c) => `${r} مطلوب · ${rd} جاهز · ${c} مكتتب`,
    process: 'معالجة',
    renewalsTag: 'محفظة العقود',
    renewalsTitle: 'طلبات تجديد العقود',
    renewalsStats: (o, d) => `${o} قيد الانتظار · ${d} مكتمل`,
    reviewRenewals: 'معالجة الطلبات',
    syncTag: 'قاعدة العقود',
    syncTitle: 'مزامنة العقود (CSV/Excel)',
    syncDesc:
      'استيراد تحديثات العقود مع التحقق من الجودة وإمكانية التراجع الآمن.',
    openSync: 'فتح مركز المزامنة',
    auditTag: 'التتبع والرقابة',
    auditTitle: 'سجل التدقيق',
    auditDesc:
      'السجل الزمني الكامل لجميع الإجراءات المنفّذة من قبل مستشاري وإدارة GAM.',
    openAudit: 'عرض السجل',
    kpiTag: 'مؤشرات القيادة',
    kpiTitle: 'نشاط فضاء زبائن GAM',
    kpiUsers: 'حسابات المستخدمين',
    kpiUsersSub: (c, p) => `زبائن موثّقون: ${c} · مهتمون: ${p}`,
    kpiComplaints: 'تذاكر الشكاوى',
    kpiComplaintsSub: (o, t) => `مفتوحة: ${o} · معالجة: ${t}`,
    kpiAvgHours: 'متوسط مدة المعالجة',
    kpiAvgHoursSub: 'الشكاوى المحلولة والمغلقة',
    hoursUnit: 'سا',
    kpiQuotes: 'طلبات عروض الأسعار',
    kpiQuotesSub: (r, rd, c) => `مطلوب: ${r} · جاهز: ${rd} · مكتتب: ${c}`,
    kpiPolicies: 'عقود GAM',
    kpiPoliciesSub: (l) => `مرتبطة بحساب زبون: ${l}`,
    kpiPreDecl: 'التصريحات المسبقة والوثائق',
    kpiPreDeclSub: (a, p) => `معتمدة: ${a} · قيد الانتظار: ${p}`,
    kpiClaims: 'الحوادث النشطة',
    kpiClaimsSub: (a, c) => `جارية: ${a} · مغلقة: ${c}`,
    kpiRenewals: 'التجديدات',
    kpiRenewalsSub: (o, d) => `قيد المعالجة: ${o} · مكتملة: ${d}`,
    funnelTag: 'الأداء التجاري',
    funnelTitle: 'مسار تحويل عروض الأسعار',
    funnelRequested: 'إجمالي الطلبات المستلمة',
    funnelReady: 'العروض المرسلة للزبائن',
    funnelConverted: 'العقود المكتتبة',
  },
}

async function logout() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function StaffDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  await io()

  const { period } = await searchParams
  const periodDays =
    period === '7' ? 7 : period === '30' ? 30 : period === '90' ? 90 : null

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)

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

  const { data: metricsData } = await supabase.rpc(
    'get_admin_dashboard_metrics',
    { p_days: periodDays }
  )
  const metrics = metricsData as AdminMetrics | null

  const quotesTotal = Math.max(1, metrics?.quotes.total ?? 0)
  const readyOrConverted =
    (metrics?.quotes.ready ?? 0) + (metrics?.quotes.converted ?? 0)
  const convertedCount = metrics?.quotes.converted ?? 0

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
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

      <div className="mx-auto max-w-7xl space-y-10 px-5 py-9 sm:px-6">
        {/* Management Modules */}
        <section>
          <h2 className="text-lg font-bold text-[#174B2D]">
            {t('staff.modules')}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/staff/complaints"
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.ticketingTag}
                </p>
                <MessageSquare
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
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
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.claimsDocsTag}
                </p>
                <FileWarning
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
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
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.commercialTag}
                </p>
                <Calculator
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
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

            <Link
              href="/staff/renewals"
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.renewalsTag}
                </p>
                <RefreshCw
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                {ui.renewalsTitle}
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {ui.renewalsStats(
                  metrics?.renewals?.open ?? 0,
                  metrics?.renewals?.completed ?? 0
                )}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.reviewRenewals}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <Link
              href="/staff/sync"
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.syncTag}
                </p>
                <Database
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-2 font-bold text-[#174B2D]">{ui.syncTitle}</h3>
              <p className="mt-1 text-xs text-[#718075]">{ui.syncDesc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.openSync}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <Link
              href="/staff/audit"
              className="group border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[#6D963F]">
                  {ui.auditTag}
                </p>
                <History
                  className="h-4 w-4 text-[#176B3A]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-2 font-bold text-[#174B2D]">{ui.auditTitle}</h3>
              <p className="mt-1 text-xs text-[#718075]">{ui.auditDesc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
                <span>{ui.openAudit}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </div>
        </section>

        {/* Core Platform KPIs with Date Filter */}
        {metrics && (
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                  {ui.kpiTag}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
                  {ui.kpiTitle}
                </h2>
                {metrics.generated_at && (
                  <p className="mt-1 text-xs text-[#89958C]">
                    {ui.updatedAt(
                      new Date(metrics.generated_at).toLocaleString(dateLocale)
                    )}
                  </p>
                )}
              </div>

              <div className="inline-flex border border-[#DCE4DC] bg-white text-xs font-semibold">
                {[
                  { key: null, href: '/staff', label: ui.periodAll },
                  { key: 7, href: '/staff?period=7', label: ui.period7 },
                  { key: 30, href: '/staff?period=30', label: ui.period30 },
                  { key: 90, href: '/staff?period=90', label: ui.period90 },
                ].map((tab) => {
                  const active = periodDays === tab.key
                  return (
                    <Link
                      key={tab.label}
                      href={tab.href}
                      className={`px-3 py-2 transition ${
                        active
                          ? 'bg-[#176B3A] text-white'
                          : 'text-[#435449] hover:bg-[#EDF5EC]'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  )
                })}
              </div>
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
                  {ui.kpiRenewals}
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.renewals?.total ?? 0}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  {ui.kpiRenewalsSub(
                    metrics.renewals?.open ?? 0,
                    metrics.renewals?.completed ?? 0
                  )}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Quote Conversion Funnel */}
        {metrics && (
          <section className="border border-[#DCE4DC] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5EBE5] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                  {ui.funnelTag}
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#174B2D]">
                  {ui.funnelTitle}
                </h2>
              </div>
              <ClipboardList
                className="h-5 w-5 text-[#176B3A]"
                aria-hidden="true"
              />
            </div>

            <div className="mt-5 space-y-4">
              {[
                {
                  label: ui.funnelRequested,
                  count: metrics.quotes.total,
                  pct: metrics.quotes.total > 0 ? 100 : 0,
                  barCls: 'bg-[#176B3A]',
                },
                {
                  label: ui.funnelReady,
                  count: readyOrConverted,
                  pct: Math.round((readyOrConverted / quotesTotal) * 100),
                  barCls: 'bg-[#6E9E3E]',
                },
                {
                  label: ui.funnelConverted,
                  count: convertedCount,
                  pct: Math.round((convertedCount / quotesTotal) * 100),
                  barCls: 'bg-[#E7C85B]',
                },
              ].map((step) => (
                <div key={step.label}>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#174B2D]">
                    <span>{step.label}</span>
                    <span>
                      {step.count} ({step.pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full bg-[#EDF1EC]">
                    <div
                      className={`h-full ${step.barCls}`}
                      style={{ width: `${Math.min(100, step.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
