'use client'

import { useState } from 'react'
import { ExternalLink, FilterX, ShieldAlert } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'
import {
  getDocumentStatusMeta,
  translateContractType,
  type DocumentStatus,
} from '@/lib/gam-data'
import DocReviewControls from './doc-review-controls'
import AiTriagePanel, { type StaffAiAssessment } from './ai-triage-panel'

export type StaffClaimPreDeclaration = {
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

type FilterMode = 'all' | 'urgent' | 'high' | 'scheduled'

const UI: Record<
  Locale,
  {
    empty: string
    emptyFiltered: string
    resetFilter: string
    showingCount: (shown: number, total: number) => string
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
    clickToFilter: string
    sortedHint: string
  }
> = {
  fr: {
    empty: 'Aucun dossier de sinistre enregistré.',
    emptyFiltered: 'Aucun dossier ne correspond à ce filtre pour le moment.',
    resetFilter: 'Afficher tous les dossiers',
    showingCount: (s, t) => `Affichage de ${s} sur ${t} dossier(s)`,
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
    clickToFilter: 'Cliquer pour filtrer',
    sortedHint:
      'File triée automatiquement par score de priorité IA (les véhicules sévèrement endommagés apparaissent en premier).',
  },
  en: {
    empty: 'No claim files recorded.',
    emptyFiltered: 'No claim files match this filter right now.',
    resetFilter: 'Show all files',
    showingCount: (s, t) => `Showing ${s} of ${t} file(s)`,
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
    clickToFilter: 'Click to filter',
    sortedHint:
      'Queue is automatically sorted by AI priority score (severely damaged vehicles surface first for faster engineer inspection).',
  },
  ar: {
    empty: 'لا توجد ملفات حوادث مسجلة.',
    emptyFiltered: 'لا توجد ملفات مطابقة لهذا الفلتر حالياً.',
    resetFilter: 'عرض جميع الملفات',
    showingCount: (s, t) => `عرض ${s} من أصل ${t} ملف`,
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
    clickToFilter: 'اضغط للتصفية',
    sortedHint:
      'يتم ترتيب الملفات تلقائياً حسب درجة الأولوية بحيث تظهر المركبات المتضررة بشدة في المقدمة لتحديد موعد أسرع مع الخبير.',
  },
}

export default function ClaimsTriageList({
  declarations,
}: {
  declarations: StaffClaimPreDeclaration[]
}) {
  const { locale } = useLanguage()
  const ui = UI[locale]
  const statusMetaMap = getDocumentStatusMeta(locale)
  const [filter, setFilter] = useState<FilterMode>('all')

  const urgentCount = declarations.filter(
    (d) => d.ai_assessment?.priority_level === 'urgent'
  ).length
  const highCount = declarations.filter(
    (d) => d.ai_assessment?.priority_level === 'high'
  ).length
  const scheduledCount = declarations.filter((d) =>
    Boolean(d.ai_assessment?.confirmed_engineer_date)
  ).length

  const filtered = declarations.filter((d) => {
    if (filter === 'urgent') return d.ai_assessment?.priority_level === 'urgent'
    if (filter === 'high') return d.ai_assessment?.priority_level === 'high'
    if (filter === 'scheduled') {
      return Boolean(d.ai_assessment?.confirmed_engineer_date)
    }
    return true
  })

  function toggleFilter(target: FilterMode) {
    if (target === 'all') {
      setFilter('all')
    } else {
      setFilter((prev) => (prev === target ? 'all' : target))
    }
  }

  return (
    <div className="space-y-6">
      {/* Clickable Priority Queue KPI Filter Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => toggleFilter('urgent')}
          aria-pressed={filter === 'urgent'}
          className={`cursor-pointer border bg-white p-4 text-start transition hover:shadow-sm ${
            filter === 'urgent'
              ? 'border-red-500 ring-2 ring-red-200'
              : 'border-red-200 hover:border-red-400'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-red-700">
            {ui.kpiUrgent}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold text-red-700">{urgentCount}</p>
            <span className="text-[11px] text-[#718075]">{ui.clickToFilter}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter('high')}
          aria-pressed={filter === 'high'}
          className={`cursor-pointer border bg-white p-4 text-start transition hover:shadow-sm ${
            filter === 'high'
              ? 'border-amber-500 ring-2 ring-amber-200'
              : 'border-amber-200 hover:border-amber-400'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-amber-700">
            {ui.kpiHigh}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold text-amber-700">{highCount}</p>
            <span className="text-[11px] text-[#718075]">{ui.clickToFilter}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter('scheduled')}
          aria-pressed={filter === 'scheduled'}
          className={`cursor-pointer border bg-white p-4 text-start transition hover:shadow-sm ${
            filter === 'scheduled'
              ? 'border-[#176B3A] ring-2 ring-[#C8DFC8]'
              : 'border-[#C8DFC8] hover:border-[#176B3A]'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-[#176B3A]">
            {ui.kpiScheduled}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold text-[#176B3A]">{scheduledCount}</p>
            <span className="text-[11px] text-[#718075]">{ui.clickToFilter}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter('all')}
          aria-pressed={filter === 'all'}
          className={`cursor-pointer border bg-white p-4 text-start transition hover:shadow-sm ${
            filter === 'all'
              ? 'border-[#174B2D] ring-2 ring-[#DCE4DC]'
              : 'border-[#DCE4DC] hover:border-[#174B2D]'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-[#718075]">
            {ui.kpiTotal}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold text-[#174B2D]">
              {declarations.length}
            </p>
            <span className="text-[11px] text-[#718075]">{ui.clickToFilter}</span>
          </div>
        </button>
      </div>

      {/* Hint & Active Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs text-[#617266]">
          <ShieldAlert className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
          <span>{ui.sortedHint}</span>
        </p>

        {filter !== 'all' && (
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-[#174B2D]">
              {ui.showingCount(filtered.length, declarations.length)}
            </span>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="inline-flex items-center gap-1 border border-[#176B3A] bg-white px-2.5 py-1 font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ui.resetFilter}</span>
            </button>
          </div>
        )}
      </div>

      {declarations.length === 0 ? (
        <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
          {ui.empty}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#DCE4DC] bg-white p-10 text-center">
          <p className="text-sm text-[#718075]">{ui.emptyFiltered}</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-3 inline-flex items-center gap-1.5 border border-[#176B3A] bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
          >
            <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ui.resetFilter}</span>
          </button>
        </div>
      ) : (
        filtered.map((decl) => {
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
  )
}
