import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, ShieldAlert } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  getDocumentStatusMeta,
  translateContractType,
  type DocumentStatus,
} from '@/lib/gam-data'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'
import DocReviewControls from './doc-review-controls'
import AiTriagePanel, { type StaffAiAssessment } from './ai-triage-panel'

export const instant = false

type StaffPreDeclaration = {
  declaration_id: string
  customer_name: string
  policy_number: string
  contract_type: string | null
  insurance_pack?: string | null
  incident_date: string
  incident_location: string
  comments: string | null
  agency_name: string | null
  submitted_at: string
  ai_assessment?: StaffAiAssessment | null
  documents: {
    document_id: string
    document_type: string
    file_name: string
    storage_path: string
    mime_type: string
    file_size_bytes: number
    status: string
    reviewer_note: string | null
    created_at: string
    download_url?: string | null
  }[]
}

const UI: Record<
  Locale,
  {
    staffTag: string
    title: string
    backStaff: string
    empty: string
    branchNA: string
    clientFallback: string
    incidentMeta: (date: string, agency: string, ref: string) => string
    notProvided: string
    docsCount: (n: number) => string
    noDocsUploaded: string
    kbUnit: string
    open: string
    kpiUrgent: string
    kpiHigh: string
    kpiScheduled: string
    kpiTotal: string
    sortedHint: string
  }
> = {
  fr: {
    staffTag: 'GAM Assurance · Personnel',
    title: 'Pré-déclarations, Triage IA & Validation des pièces',
    backStaff: 'Tableau de bord staff',
    empty: 'Aucune pré-déclaration enregistrée.',
    branchNA: 'Branche N/A',
    clientFallback: 'Client',
    incidentMeta: (d, a, r) => `Incident du ${d} · Agence : ${a} · Réf : ${r}`,
    notProvided: 'Non renseignée',
    docsCount: (n) => `${n} pièce(s)`,
    noDocsUploaded: 'Aucune pièce déposée par le client pour le moment.',
    kbUnit: 'Ko',
    open: 'Ouvrir',
    kpiUrgent: 'Urgents (Sévères)',
    kpiHigh: 'Priorité élevée',
    kpiScheduled: 'Expertises planifiées',
    kpiTotal: 'Total dossiers',
    sortedHint:
      'File triée automatiquement par score de priorité IA (les véhicules sévèrement endommagés apparaissent en premier).',
  },
  en: {
    staffTag: 'GAM Assurance · Staff',
    title: 'Pre-declarations, AI Triage & Document Verification',
    backStaff: 'Staff dashboard',
    empty: 'No pre-declarations recorded.',
    branchNA: 'Line N/A',
    clientFallback: 'Customer',
    incidentMeta: (d, a, r) => `Incident on ${d} · Agency: ${a} · Ref: ${r}`,
    notProvided: 'Not provided',
    docsCount: (n) => `${n} document(s)`,
    noDocsUploaded: 'No documents uploaded by the customer yet.',
    kbUnit: 'KB',
    open: 'Open',
    kpiUrgent: 'Urgent (Severe)',
    kpiHigh: 'High priority',
    kpiScheduled: 'Scheduled inspections',
    kpiTotal: 'Total files',
    sortedHint:
      'Queue is automatically sorted by AI priority score (severely damaged vehicles surface first for faster engineer inspection).',
  },
  ar: {
    staffTag: 'GAM للتأمين · الموظفون',
    title: 'التصريحات المسبقة، الفرز بالذكاء الاصطناعي والتحقق من الوثائق',
    backStaff: 'لوحة تحكم الموظفين',
    empty: 'لا توجد تصريحات مسبقة مسجلة.',
    branchNA: 'فرع غير محدد',
    clientFallback: 'زبون',
    incidentMeta: (d, a, r) =>
      `حادث بتاريخ ${d} · الوكالة: ${a} · المرجع: ${r}`,
    notProvided: 'غير محددة',
    docsCount: (n) => `${n} وثيقة`,
    noDocsUploaded: 'لم يرفع الزبون أي وثيقة حتى الآن.',
    kbUnit: 'ك.ب',
    open: 'فتح',
    kpiUrgent: 'عاجل (أضرار شديدة)',
    kpiHigh: 'أولوية مرتفعة',
    kpiScheduled: 'مواعيد خبرة مؤكدة',
    kpiTotal: 'إجمالي الملفات',
    sortedHint:
      'يتم ترتيب الملفات تلقائياً حسب درجة الأولوية بحيث تظهر المركبات المتضررة بشدة في المقدمة لتحديد موعد أسرع مع الخبير.',
  },
}

export default async function StaffPreDeclarationsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const statusMetaMap = getDocumentStatusMeta(locale)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) redirect('/dashboard')

  const { data } = await supabase.rpc('get_staff_pre_declarations')
  const rawDeclarations = (data || []) as StaffPreDeclaration[]

  const declarations = await Promise.all(
    rawDeclarations.map(async (decl) => ({
      ...decl,
      documents: await Promise.all(
        (decl.documents || []).map(async (doc) => {
          const { data: signed } = await supabase.storage
            .from('pre-declaration-documents')
            .createSignedUrl(doc.storage_path, 300)
          return { ...doc, download_url: signed?.signedUrl || null }
        })
      ),
    }))
  )

  const urgentCount = declarations.filter(
    (d) => d.ai_assessment?.priority_level === 'urgent'
  ).length
  const highCount = declarations.filter(
    (d) => d.ai_assessment?.priority_level === 'high'
  ).length
  const scheduledCount = declarations.filter((d) =>
    Boolean(d.ai_assessment?.confirmed_engineer_date)
  ).length

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
            >
              <ArrowLeft
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
              <span>{ui.backStaff}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {/* Priority Queue KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-red-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-red-700">
              {ui.kpiUrgent}
            </p>
            <p className="mt-1 text-2xl font-bold text-red-700">{urgentCount}</p>
          </div>
          <div className="border border-amber-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-amber-700">
              {ui.kpiHigh}
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{highCount}</p>
          </div>
          <div className="border border-[#C8DFC8] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#176B3A]">
              {ui.kpiScheduled}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#176B3A]">
              {scheduledCount}
            </p>
          </div>
          <div className="border border-[#DCE4DC] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#718075]">
              {ui.kpiTotal}
            </p>
            <p className="mt-1 text-2xl font-bold text-[#174B2D]">
              {declarations.length}
            </p>
          </div>
        </div>

        <p className="flex items-center gap-2 text-xs text-[#617266]">
          <ShieldAlert className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
          <span>{ui.sortedHint}</span>
        </p>

        {declarations.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            {ui.empty}
          </div>
        ) : (
          declarations.map((decl) => {
            const isUrgent = decl.ai_assessment?.priority_level === 'urgent'
            return (
              <article
                key={decl.declaration_id}
                className={`border bg-white p-6 ${
                  isUrgent
                    ? 'border-s-4 border-red-400 shadow-[0_6px_24px_rgba(220,38,38,0.08)]'
                    : 'border-[#DCE4DC]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#6D963F]">
                      {decl.policy_number} ·{' '}
                      {decl.contract_type
                        ? translateContractType(decl.contract_type, locale)
                        : ui.branchNA}
                      {decl.insurance_pack ? ` · ${decl.insurance_pack}` : ''}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#174B2D]">
                      {decl.customer_name || ui.clientFallback} —{' '}
                      {decl.incident_location}
                    </h2>
                    <p className="mt-1 text-xs text-[#718075]">
                      {ui.incidentMeta(
                        decl.incident_date,
                        decl.agency_name || ui.notProvided,
                        decl.declaration_id
                      )}
                    </p>
                  </div>
                  <span className="border border-[#E8DCA8] bg-[#FBF7E8] px-3 py-1 text-xs font-semibold text-[#80691C]">
                    {ui.docsCount(decl.documents.length)}
                  </span>
                </div>

                {/* AI Damage Triage & Engineer Priority Panel */}
                <AiTriagePanel
                  declarationId={decl.declaration_id}
                  documents={decl.documents}
                  initialAssessment={decl.ai_assessment || null}
                />

                {decl.documents.length === 0 ? (
                  <p className="mt-4 text-xs text-[#89958C]">
                    {ui.noDocsUploaded}
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {decl.documents.map((doc) => {
                      const st =
                        (doc.status as DocumentStatus) in statusMetaMap
                          ? (doc.status as DocumentStatus)
                          : 'pending'
                      const meta = statusMetaMap[st]
                      return (
                        <div
                          key={doc.document_id}
                          className="border border-[#E5EBE5] bg-[#FAFBF9] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#174B2D]">
                                {doc.document_type} — {doc.file_name}
                              </p>
                              <p className="text-xs text-[#718075]">
                                {(doc.file_size_bytes / 1024).toFixed(0)}{' '}
                                {ui.kbUnit} · {doc.mime_type}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span
                                className={`border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              {doc.download_url && (
                                <a
                                  href={doc.download_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A] underline"
                                >
                                  <span>{ui.open}</span>
                                  <ExternalLink
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                </a>
                              )}
                            </div>
                          </div>
                          <DocReviewControls
                            documentId={doc.document_id}
                            currentStatus={doc.status}
                            currentNote={doc.reviewer_note}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </main>
  )
}
