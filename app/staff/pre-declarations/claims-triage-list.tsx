'use client'

import { useState } from 'react'
import {
  ArrowLeft,
  CalendarCheck2,
  ChevronRight,
  ExternalLink,
  FileText,
  FilterX,
  MapPin,
  MessageSquareText,
  ShieldAlert,
} from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'
import {
  getDocumentStatusMeta,
  translateContractType,
  type DocumentStatus,
} from '@/lib/gam-data'
import { formatDzd, type PriorityLevel } from '@/lib/damage-triage'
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

const PRIO_PILL_STYLE: Record<PriorityLevel, string> = {
  urgent: 'border-red-300 bg-red-50 text-red-800',
  high: 'border-amber-300 bg-amber-50 text-amber-800',
  normal: 'border-[#C8DFC8] bg-[#EFF7ED] text-[#176B3A]',
  low: 'border-[#DCE4DC] bg-[#F4F6F2] text-[#526258]',
  manual_review: 'border-slate-300 bg-slate-100 text-slate-700',
}

const UI: Record<
  Locale,
  {
    empty: string
    emptyFiltered: string
    resetFilter: string
    showingCount: (shown: number, total: number) => string
    queueTitle: string
    backToList: string
    selectHint: string
    notAnalyzed: string
    branchNA: string
    clientFallback: string
    incidentMeta: (date: string, agency: string, ref: string) => string
    commentsLabel: string
    documentsHeading: string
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
    prioShort: Record<PriorityLevel, string>
  }
> = {
  fr: {
    empty: 'Aucun dossier de sinistre enregistré.',
    emptyFiltered: 'Aucun dossier ne correspond à ce filtre pour le moment.',
    resetFilter: 'Afficher tous les dossiers',
    showingCount: (s, t) => `${s} sur ${t} dossier(s)`,
    queueTitle: 'Dossiers de sinistres',
    backToList: 'Retour à la liste des dossiers',
    selectHint: 'Sélectionnez un dossier dans la liste pour afficher les détails.',
    notAnalyzed: 'Non analysé',
    branchNA: 'Branche N/A',
    clientFallback: 'Client',
    incidentMeta: (d, a, r) => `Incident du ${d} · Agence : ${a} · Réf : ${r}`,
    commentsLabel: 'Description fournie par le client',
    documentsHeading: 'Pièces justificatives déposées',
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
      'File triée par priorité IA · Cliquez sur un dossier à gauche pour l’ouvrir.',
    prioShort: {
      urgent: 'URGENT',
      high: 'ÉLEVÉE',
      normal: 'NORMALE',
      low: 'BASSE',
      manual_review: 'REVUE',
    },
  },
  en: {
    empty: 'No claim files recorded.',
    emptyFiltered: 'No claim files match this filter right now.',
    resetFilter: 'Show all files',
    showingCount: (s, t) => `${s} of ${t} file(s)`,
    queueTitle: 'Claim files queue',
    backToList: 'Back to claims list',
    selectHint: 'Select a claim from the list to inspect full details.',
    notAnalyzed: 'Not analyzed',
    branchNA: 'Line N/A',
    clientFallback: 'Customer',
    incidentMeta: (d, a, r) => `Incident on ${d} · Agency: ${a} · Ref: ${r}`,
    commentsLabel: 'Customer incident description',
    documentsHeading: 'Uploaded supporting documents',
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
      'Sorted automatically by AI priority score · Select any claim to open details.',
    prioShort: {
      urgent: 'URGENT',
      high: 'HIGH',
      normal: 'NORMAL',
      low: 'LOW',
      manual_review: 'REVIEW',
    },
  },
  ar: {
    empty: 'لا توجد ملفات حوادث مسجلة.',
    emptyFiltered: 'لا توجد ملفات مطابقة لهذا الفلتر حالياً.',
    resetFilter: 'عرض جميع الملفات',
    showingCount: (s, t) => `${s} من أصل ${t} ملف`,
    queueTitle: 'قائمة ملفات الحوادث',
    backToList: 'العودة إلى قائمة الملفات',
    selectHint: 'اختر ملفاً من القائمة لعرض جميع التفاصيل.',
    notAnalyzed: 'غير محلّل',
    branchNA: 'فرع غير محدد',
    clientFallback: 'زبون',
    incidentMeta: (d, a, r) =>
      `حادث بتاريخ ${d} · الوكالة: ${a} · المرجع: ${r}`,
    commentsLabel: 'وصف الحادث المقدم من الزبون',
    documentsHeading: 'الوثائق والصور المرفقة',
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
      'مرتّبة تلقائياً حسب أولوية الذكاء الاصطناعي · اضغط على أي ملف لفتح تفاصيله.',
    prioShort: {
      urgent: 'عاجل',
      high: 'مرتفعة',
      normal: 'عادية',
      low: 'منخفضة',
      manual_review: 'مراجعة',
    },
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
  const [selectedId, setSelectedId] = useState<string>(
    declarations[0]?.declaration_id || ''
  )
  const [mobileShowDetail, setMobileShowDetail] = useState(false)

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

  // Keep selection valid whenever filter changes
  const activeDeclaration =
    filtered.find((d) => d.declaration_id === selectedId) || filtered[0] || null

  function toggleFilter(target: FilterMode) {
    const nextFilter: FilterMode =
      target === 'all' ? 'all' : filter === target ? 'all' : target
    setFilter(nextFilter)
    setMobileShowDetail(false)
  }

  function handleSelectClaim(id: string) {
    setSelectedId(id)
    setMobileShowDetail(true)
  }

  return (
    <div>
      {/* Sticky Compact Filter Bar pinned directly under the 64px top header */}
      <div className="sticky top-16 z-30 border-b border-[#DCE4DC] bg-[#F4F6F2]/95 shadow-[0_1px_3px_rgba(23,75,45,0.05)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFilter('urgent')}
              aria-pressed={filter === 'urgent'}
              className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1 text-xs font-semibold transition ${
                filter === 'urgent'
                  ? 'border-red-600 bg-red-600 text-white shadow-xs'
                  : 'border-red-200 bg-white text-red-700 hover:border-red-400 hover:bg-red-50'
              }`}
            >
              <span>{ui.kpiUrgent}</span>
              <span
                className={`px-1.5 py-0.5 text-[11px] font-bold ${
                  filter === 'urgent'
                    ? 'bg-white/20 text-white'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {urgentCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleFilter('high')}
              aria-pressed={filter === 'high'}
              className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1 text-xs font-semibold transition ${
                filter === 'high'
                  ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                  : 'border-amber-200 bg-white text-amber-800 hover:border-amber-400 hover:bg-amber-50'
              }`}
            >
              <span>{ui.kpiHigh}</span>
              <span
                className={`px-1.5 py-0.5 text-[11px] font-bold ${
                  filter === 'high'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {highCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleFilter('scheduled')}
              aria-pressed={filter === 'scheduled'}
              className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1 text-xs font-semibold transition ${
                filter === 'scheduled'
                  ? 'border-[#176B3A] bg-[#176B3A] text-white shadow-xs'
                  : 'border-[#C8DFC8] bg-white text-[#176B3A] hover:border-[#176B3A] hover:bg-[#EFF7ED]'
              }`}
            >
              <span>{ui.kpiScheduled}</span>
              <span
                className={`px-1.5 py-0.5 text-[11px] font-bold ${
                  filter === 'scheduled'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#EFF7ED] text-[#176B3A]'
                }`}
              >
                {scheduledCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleFilter('all')}
              aria-pressed={filter === 'all'}
              className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1 text-xs font-semibold transition ${
                filter === 'all'
                  ? 'border-[#174B2D] bg-[#174B2D] text-white shadow-xs'
                  : 'border-[#DCE4DC] bg-white text-[#26392D] hover:border-[#174B2D] hover:bg-[#FAFBF9]'
              }`}
            >
              <span>{ui.kpiTotal}</span>
              <span
                className={`px-1.5 py-0.5 text-[11px] font-bold ${
                  filter === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F4F6F2] text-[#174B2D]'
                }`}
              >
                {declarations.length}
              </span>
            </button>

            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => toggleFilter('all')}
                className="inline-flex cursor-pointer items-center gap-1 border border-[#176B3A] bg-white px-2 py-1 text-[11px] font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
              >
                <FilterX className="h-3 w-3" aria-hidden="true" />
                <span>{ui.resetFilter}</span>
              </button>
            )}
          </div>

          <p className="hidden items-center gap-1.5 text-[11px] text-[#617266] xl:flex">
            <ShieldAlert className="h-3.5 w-3.5 text-[#176B3A]" aria-hidden="true" />
            <span>{ui.sortedHint}</span>
          </p>
        </div>
      </div>

      {/* Main Master-Detail Claims Workspace */}
      <div className="mx-auto max-w-[1680px] px-4 py-4 sm:px-6 lg:px-8">

      {declarations.length === 0 ? (
        <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
          {ui.empty}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#DCE4DC] bg-white p-10 text-center">
          <p className="text-sm text-[#718075]">{ui.emptyFiltered}</p>
          <button
            type="button"
            onClick={() => toggleFilter('all')}
            className="mt-3 inline-flex items-center gap-1.5 border border-[#176B3A] bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
          >
            <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ui.resetFilter}</span>
          </button>
        </div>
      ) : (
        /* Master-Detail Split Layout: compact stacked claims queue on start side, wide detail pane on end side */
        <div className="grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
          {/* LEFT / MASTER SIDEBAR QUEUE */}
          <aside
            aria-label={ui.queueTitle}
            className={`border border-[#DCE4DC] bg-white lg:sticky lg:top-[124px] lg:flex lg:max-h-[calc(100vh-8.75rem)] lg:flex-col ${
              mobileShowDetail ? 'hidden lg:flex' : 'block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#E5EBE5] bg-[#FAFBF9] px-4 py-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
                {ui.queueTitle}
              </h2>
              <span className="border border-[#DCE4DC] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#526258]">
                {ui.showingCount(filtered.length, declarations.length)}
              </span>
            </div>

            <div className="divide-y divide-[#E5EBE5] overflow-y-auto">
              {filtered.map((decl) => {
                const isSelected =
                  activeDeclaration?.declaration_id === decl.declaration_id
                const ai = decl.ai_assessment
                const isUrgent = ai?.priority_level === 'urgent'

                return (
                  <button
                    key={decl.declaration_id}
                    type="button"
                    onClick={() => handleSelectClaim(decl.declaration_id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`group flex w-full cursor-pointer flex-col gap-1 px-3.5 py-3 text-start transition ${
                      isSelected
                        ? 'border-s-4 border-s-[#176B3A] bg-[#EFF7ED]'
                        : isUrgent
                          ? 'border-s-4 border-s-red-400 bg-white hover:bg-[#FAFBF9]'
                          : 'border-s-4 border-s-transparent bg-white hover:bg-[#FAFBF9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] font-bold uppercase text-[#6D963F]">
                        {decl.policy_number}
                      </span>
                      {ai ? (
                        <span
                          className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold ${PRIO_PILL_STYLE[ai.priority_level]}`}
                        >
                          {ui.prioShort[ai.priority_level]} · {ai.priority_score}
                        </span>
                      ) : (
                        <span className="shrink-0 border border-[#DCE4DC] bg-[#F4F6F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#718075]">
                          {ui.notAnalyzed}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-[#174B2D]">
                        {decl.customer_name || ui.clientFallback}
                      </p>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 transition rtl:rotate-180 ${
                          isSelected
                            ? 'text-[#176B3A]'
                            : 'text-[#A0ADA4] group-hover:text-[#176B3A]'
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <p className="flex items-center gap-1 truncate text-xs text-[#526258]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#718075]" aria-hidden="true" />
                      <span className="truncate">{decl.incident_location}</span>
                    </p>

                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#718075]">
                      {decl.insurance_pack && (
                        <span className="border border-[#E5EBE5] bg-white px-1.5 py-0.5 font-medium text-[#26392D]">
                          {decl.insurance_pack}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        <span>{ui.docsCount(decl.documents.length)}</span>
                      </span>
                      <span>· {decl.incident_date}</span>
                    </div>

                    {(ai?.confirmed_engineer_date ||
                      (ai?.estimated_refund_max_dzd !== null &&
                        ai?.estimated_refund_max_dzd !== undefined)) && (
                      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBE5]/80 pt-1.5 text-[11px]">
                        {ai?.estimated_refund_min_dzd !== null &&
                        ai?.estimated_refund_max_dzd !== null ? (
                          <span className="font-semibold text-[#174B2D]">
                            {ai.estimated_refund_min_dzd ===
                            ai.estimated_refund_max_dzd
                              ? formatDzd(ai.estimated_refund_max_dzd, locale)
                              : `${formatDzd(ai.estimated_refund_min_dzd, locale)} – ${formatDzd(ai.estimated_refund_max_dzd, locale)}`}
                          </span>
                        ) : (
                          <span />
                        )}
                        {ai?.confirmed_engineer_date && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#176B3A]">
                            <CalendarCheck2 className="h-3 w-3" aria-hidden="true" />
                            <span>{ai.confirmed_engineer_date}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </aside>

          {/* RIGHT / DETAIL WORKSPACE */}
          <div
            className={`min-w-0 ${
              mobileShowDetail ? 'block' : 'hidden lg:block'
            }`}
          >
            {!activeDeclaration ? (
              <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
                {ui.selectHint}
              </div>
            ) : (
              <article
                key={activeDeclaration.declaration_id}
                className={`border bg-white p-5 sm:p-6 ${
                  activeDeclaration.ai_assessment?.priority_level === 'urgent'
                    ? 'border-s-4 border-red-400 shadow-[0_6px_24px_rgba(220,38,38,0.06)]'
                    : 'border-[#DCE4DC]'
                }`}
              >
                {/* Mobile-only back button to return to the stacked queue */}
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] hover:underline lg:hidden"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    aria-hidden="true"
                  />
                  <span>{ui.backToList}</span>
                </button>

                {/* Active Claim Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase text-[#6D963F]">
                      {activeDeclaration.policy_number} ·{' '}
                      {activeDeclaration.contract_type
                        ? translateContractType(
                            activeDeclaration.contract_type,
                            locale
                          )
                        : ui.branchNA}
                      {activeDeclaration.insurance_pack
                        ? ` · ${activeDeclaration.insurance_pack}`
                        : ''}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#174B2D] sm:text-xl">
                      {activeDeclaration.customer_name || ui.clientFallback} —{' '}
                      {activeDeclaration.incident_location}
                    </h2>
                    <p className="mt-1 text-xs text-[#718075]">
                      {ui.incidentMeta(
                        activeDeclaration.incident_date,
                        activeDeclaration.agency_name || ui.notProvided,
                        activeDeclaration.declaration_id
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 border border-[#E8DCA8] bg-[#FBF7E8] px-3 py-1 text-xs font-semibold text-[#80691C]">
                    {ui.docsCount(activeDeclaration.documents.length)}
                  </span>
                </div>

                {/* Customer Incident Comments (when provided) */}
                {activeDeclaration.comments && (
                  <div className="mt-4 border border-[#E5EBE5] bg-[#FAFBF9] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#617266]">
                      <MessageSquareText
                        className="h-3.5 w-3.5 text-[#176B3A]"
                        aria-hidden="true"
                      />
                      <span>{ui.commentsLabel}</span>
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#17251C]">
                      {activeDeclaration.comments}
                    </p>
                  </div>
                )}

                {/* AI Damage Triage & Engineer Priority Panel */}
                <AiTriagePanel
                  key={activeDeclaration.declaration_id}
                  declarationId={activeDeclaration.declaration_id}
                  documents={activeDeclaration.documents}
                  initialAssessment={activeDeclaration.ai_assessment || null}
                />

                {/* Uploaded Documents & Staff Verification Controls */}
                <div className="mt-6 border-t border-[#E5EBE5] pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
                    {ui.documentsHeading} ({activeDeclaration.documents.length})
                  </h3>

                  {activeDeclaration.documents.length === 0 ? (
                    <p className="mt-3 text-xs text-[#89958C]">
                      {ui.noDocsUploaded}
                    </p>
                  ) : (
                    <div className="mt-3 grid gap-3 xl:grid-cols-2">
                      {activeDeclaration.documents.map((doc) => {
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
                              key={doc.document_id}
                              documentId={doc.document_id}
                              currentStatus={doc.status}
                              currentNote={doc.reviewer_note}
                            />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </article>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
