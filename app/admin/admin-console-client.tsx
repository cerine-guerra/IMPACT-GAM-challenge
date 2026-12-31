'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity,
  BarChart3,
  CheckCircle2,
  History,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

export type AdminOverviewData = {
  generated_at: string
  summary: {
    total_policies: number
    active_policies: number
    total_clients: number
    total_prospects: number
    active_staff: number
    active_admins: number
    pending_access_requests: number
    total_claims: number
    urgent_claims: number
    scheduled_inspections: number
    open_complaints: number
    treated_complaints: number
    total_quotes: number
    total_renewals: number
    total_audit_events: number
  }
  policies_by_pack: { pack: string; count: number }[]
  claims_by_severity: { severity: string; count: number }[]
  complaints_by_status: { status: string; count: number }[]
  staff_activity: {
    user_id: string
    role: string
    email: string
    full_name: string
    created_at: string
    ai_triages: number
    inspections_scheduled: number
    docs_reviewed: number
    complaint_replies: number
    audit_actions: number
    last_activity_at: string | null
  }[]
  access_requests: {
    id: string
    user_id: string
    email: string
    full_name: string
    department: string | null
    employee_code: string | null
    requested_role: 'staff' | 'admin'
    status: 'pending' | 'approved' | 'rejected' | 'revoked'
    review_note: string | null
    reviewed_at: string | null
    created_at: string
    reviewer_name: string | null
  }[]
  audit_logs: {
    id: string
    actor_id: string
    actor_name: string
    actor_role: string
    action_type: string
    target_type: string
    target_id: string
    summary: string
    created_at: string
  }[]
}

type AdminTab = 'analytics' | 'staff' | 'access' | 'audit'

const UI: Record<
  Locale,
  {
    tabs: Record<AdminTab, string>
    kpis: {
      policies: string
      users: string
      claims: string
      complaints: string
      pendingAuth: string
      auditEvents: string
    }
    packChartTitle: string
    severityChartTitle: string
    complaintsChartTitle: string
    opsFunnelTitle: string
    staffActivityTitle: string
    staffActivitySub: string
    colMember: string
    colRole: string
    colTriages: string
    colInspections: string
    colDocs: string
    colReplies: string
    colTotalActions: string
    colLastActive: string
    pendingTitle: string
    noPending: string
    approveBtn: string
    rejectBtn: string
    revokeBtn: string
    activeTeamTitle: string
    youBadge: string
    provisionTitle: string
    provisionSub: string
    fullName: string
    email: string
    department: string
    password: string
    role: string
    createBtn: string
    creating: string
    auditTitle: string
    auditSearchPh: string
    auditColDate: string
    auditColActor: string
    auditColAction: string
    auditColSummary: string
    noAudit: string
    historyTitle: string
    sevLabels: Record<string, string>
  }
> = {
  fr: {
    tabs: {
      analytics: 'Visualisation & Données',
      staff: 'Activité du personnel',
      access: 'Autorisations & Équipe',
      audit: 'Journaux d’audit',
    },
    kpis: {
      policies: 'Contrats GAM (Actifs / Total)',
      users: 'Clients & Prospects',
      claims: 'Sinistres (Urgents / Total)',
      complaints: 'Réclamations (Traitées / Total)',
      pendingAuth: 'Demandes d’accès en attente',
      auditEvents: 'Événements d’audit tracés',
    },
    packChartTitle: 'Répartition des contrats par Pack GAM',
    severityChartTitle: 'Sinistres par niveau de gravité IA',
    complaintsChartTitle: 'Réclamations par statut',
    opsFunnelTitle: 'Volume opérationnel de la plateforme',
    staffActivityTitle: 'Suivi de l’activité des conseillers et administrateurs',
    staffActivitySub:
      'Mesure en temps réel des triages IA, expertises planifiées, pièces vérifiées, réponses réclamations et actions auditées.',
    colMember: 'Membre',
    colRole: 'Rôle',
    colTriages: 'Triages IA',
    colInspections: 'Expertises',
    colDocs: 'Pièces revues',
    colReplies: 'Réponses',
    colTotalActions: 'Actions audit',
    colLastActive: 'Dernière activité',
    pendingTitle: 'Demandes d’accès interne en attente d’autorisation',
    noPending: 'Aucune demande d’accès en attente.',
    approveBtn: 'Autoriser',
    rejectBtn: 'Refuser',
    revokeBtn: 'Révoquer',
    activeTeamTitle: 'Équipe interne autorisée (Staff & Admins)',
    youBadge: 'Vous',
    provisionTitle: 'Créer directement un compte Staff ou Admin',
    provisionSub:
      'Un administrateur actif peut créer et autoriser immédiatement un nouveau collaborateur GAM.',
    fullName: 'Nom complet',
    email: 'E-mail professionnel',
    department: 'Direction / Agence',
    password: 'Mot de passe initial (10+ car., Maj, min, chiffre)',
    role: 'Rôle attribué',
    createBtn: 'Créer et autoriser le compte',
    creating: 'Création…',
    auditTitle: 'Journal d’audit complet (Réservé aux Administrateurs)',
    auditSearchPh: 'Rechercher par acteur, action ou résumé…',
    auditColDate: 'Date & Heure',
    auditColActor: 'Acteur',
    auditColAction: 'Action',
    auditColSummary: 'Détail',
    noAudit: 'Aucun événement correspondant.',
    historyTitle: 'Historique des décisions d’autorisation',
    sevLabels: {
      severe: 'Sévère (Urgent)',
      moderate: 'Modéré',
      minor: 'Mineur',
      no_damage: 'Aucun dommage',
      manual_review: 'Revue manuelle',
    },
  },
  en: {
    tabs: {
      analytics: 'Platform Analytics',
      staff: 'Staff Activity',
      access: 'Authorizations & Team',
      audit: 'Audit Logs',
    },
    kpis: {
      policies: 'GAM Policies (Active / Total)',
      users: 'Clients & Prospects',
      claims: 'Claims (Urgent / Total)',
      complaints: 'Complaints (Treated / Total)',
      pendingAuth: 'Pending Access Requests',
      auditEvents: 'Tracked Audit Events',
    },
    packChartTitle: 'Policy Portfolio by GAM Pack',
    severityChartTitle: 'Claims by AI Damage Severity',
    complaintsChartTitle: 'Complaints by Status',
    opsFunnelTitle: 'Platform Operational Volume',
    staffActivityTitle: 'Staff & Administrator Activity Tracking',
    staffActivitySub:
      'Real-time visibility into AI triages, scheduled engineer inspections, reviewed documents, complaint replies, and audited actions.',
    colMember: 'Member',
    colRole: 'Role',
    colTriages: 'AI Triages',
    colInspections: 'Inspections',
    colDocs: 'Docs Reviewed',
    colReplies: 'Replies',
    colTotalActions: 'Audit Actions',
    colLastActive: 'Last Activity',
    pendingTitle: 'Pending Staff & Admin Authorization Requests',
    noPending: 'No pending access requests.',
    approveBtn: 'Authorize',
    rejectBtn: 'Reject',
    revokeBtn: 'Revoke',
    activeTeamTitle: 'Authorized Internal Team (Staff & Admins)',
    youBadge: 'You',
    provisionTitle: 'Directly Provision a Staff or Admin Account',
    provisionSub:
      'An active administrator can directly create and authorize a new GAM team account.',
    fullName: 'Full name',
    email: 'Work email',
    department: 'Department / Agency',
    password: 'Initial password (10+ chars, upper, lower, digit)',
    role: 'Assigned role',
    createBtn: 'Create & Authorize Account',
    creating: 'Provisioning…',
    auditTitle: 'Full Platform Audit Trail (Admin Only)',
    auditSearchPh: 'Search by actor, action, or summary…',
    auditColDate: 'Timestamp',
    auditColActor: 'Actor',
    auditColAction: 'Action',
    auditColSummary: 'Details',
    noAudit: 'No matching audit events.',
    historyTitle: 'Authorization Decision History',
    sevLabels: {
      severe: 'Severe (Urgent)',
      moderate: 'Moderate',
      minor: 'Minor',
      no_damage: 'No damage',
      manual_review: 'Manual review',
    },
  },
  ar: {
    tabs: {
      analytics: 'تحليلات المنصة',
      staff: 'نشاط الموظفين',
      access: 'التفويضات والفريق',
      audit: 'سجلات التدقيق',
    },
    kpis: {
      policies: 'عقود GAM (نشطة / الإجمالي)',
      users: 'الزبائن والمهتمون',
      claims: 'الحوادث (عاجلة / الإجمالي)',
      complaints: 'الشكاوى (معالجة / الإجمالي)',
      pendingAuth: 'طلبات وصول معلقة',
      auditEvents: 'أحداث التدقيق المسجلة',
    },
    packChartTitle: 'توزيع العقود حسب باقات GAM',
    severityChartTitle: 'الحوادث حسب شدة الذكاء الاصطناعي',
    complaintsChartTitle: 'الشكاوى حسب الحالة',
    opsFunnelTitle: 'حجم العمليات على المنصة',
    staffActivityTitle: 'متابعة نشاط الموظفين والمديرين',
    staffActivitySub:
      'رصد مباشر لعمليات الفرز بالذكاء الاصطناعي، مواعيد الخبراء، مراجعة الوثائق، الردود على الشكاوى والإجراءات المسجلة.',
    colMember: 'العضو',
    colRole: 'الدور',
    colTriages: 'فرز IA',
    colInspections: 'مواعيد خبرة',
    colDocs: 'وثائق مراجعة',
    colReplies: 'ردود',
    colTotalActions: 'إجراءات التدقيق',
    colLastActive: 'آخر نشاط',
    pendingTitle: 'طلبات اعتماد حسابات الموظفين والمديرين المعلقة',
    noPending: 'لا توجد طلبات معلقة حالياً.',
    approveBtn: 'اعتماد',
    rejectBtn: 'رفض',
    revokeBtn: 'إلغاء الصلاحية',
    activeTeamTitle: 'الفريق الداخلي المعتمد (موظفون ومديرون)',
    youBadge: 'أنت',
    provisionTitle: 'إنشاء حساب موظف أو مدير مباشرة',
    provisionSub: 'يمكن للمدير النشط إنشاء وتفويض حساب جديد مباشرة.',
    fullName: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    department: 'المديرية / الوكالة',
    password: 'كلمة المرور الأولية (10+ أحرف، كبير وصغير ورقم)',
    role: 'الدور الممنوح',
    createBtn: 'إنشاء واعتماد الحساب',
    creating: 'جارٍ الإنشاء…',
    auditTitle: 'سجل التدقيق الكامل (للمديرين فقط)',
    auditSearchPh: 'بحث بالموظف أو الإجراء أو التفاصيل…',
    auditColDate: 'التاريخ والوقت',
    auditColActor: 'الفاعل',
    auditColAction: 'الإجراء',
    auditColSummary: 'التفاصيل',
    noAudit: 'لا توجد سجلات مطابقة.',
    historyTitle: 'سجل قرارات الاعتماد',
    sevLabels: {
      severe: 'شديد (عاجل)',
      moderate: 'متوسط',
      minor: 'خفيف',
      no_damage: 'بدون ضرر',
      manual_review: 'مراجعة يدوية',
    },
  },
}

const SEV_BAR_COLOR: Record<string, string> = {
  severe: 'bg-red-600',
  moderate: 'bg-amber-500',
  minor: 'bg-[#176B3A]',
  no_damage: 'bg-slate-400',
  manual_review: 'bg-slate-500',
}

export default function AdminConsoleClient({
  overview,
  currentAdminId,
}: {
  overview: AdminOverviewData
  currentAdminId: string
}) {
  const { locale } = useLanguage()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics')
  const [auditQuery, setAuditQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  // Direct provisioning state
  const [provName, setProvName] = useState('')
  const [provEmail, setProvEmail] = useState('')
  const [provDept, setProvDept] = useState('')
  const [provPass, setProvPass] = useState('')
  const [provRole, setProvRole] = useState<'staff' | 'admin'>('staff')
  const [provisioning, setProvisioning] = useState(false)

  const s = overview.summary
  const pendingRequests = overview.access_requests.filter(
    (r) => r.status === 'pending'
  )
  const decidedRequests = overview.access_requests.filter(
    (r) => r.status !== 'pending'
  )

  const maxPackCount = Math.max(
    1,
    ...overview.policies_by_pack.map((p) => p.count)
  )
  const totalScoredClaims = Math.max(
    1,
    overview.claims_by_severity.reduce((acc, c) => acc + c.count, 0)
  )
  const totalComplaints = Math.max(1, s.open_complaints + s.treated_complaints)
  const maxStaffScore = Math.max(
    1,
    ...overview.staff_activity.map(
      (m) =>
        m.audit_actions +
        m.ai_triages +
        m.inspections_scheduled +
        m.docs_reviewed +
        m.complaint_replies
    )
  )

  const filteredAudit = overview.audit_logs.filter((log) => {
    const q = auditQuery.trim().toLowerCase()
    if (!q) return true
    return (
      log.actor_name.toLowerCase().includes(q) ||
      log.action_type.toLowerCase().includes(q) ||
      log.summary.toLowerCase().includes(q) ||
      log.target_type.toLowerCase().includes(q)
    )
  })

  async function handleReview(
    requestId: string,
    decision: 'approved' | 'rejected'
  ) {
    setBusyId(requestId)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'review', requestId, decision }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Action failed' })
      } else {
        setFeedback({ ok: true, msg: `Request ${decision} successfully.` })
        router.refresh()
      }
    } catch {
      setFeedback({ ok: false, msg: 'Network error' })
    } finally {
      setBusyId(null)
    }
  }

  async function handleRevoke(targetUserId: string) {
    setBusyId(targetUserId)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke_user', targetUserId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Revocation failed' })
      } else {
        setFeedback({ ok: true, msg: 'Internal access revoked.' })
        router.refresh()
      }
    } catch {
      setFeedback({ ok: false, msg: 'Network error' })
    } finally {
      setBusyId(null)
    }
  }

  async function handleProvision(e: FormEvent) {
    e.preventDefault()
    setProvisioning(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'provision',
          fullName: provName,
          email: provEmail,
          department: provDept,
          password: provPass,
          role: provRole,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Provisioning failed' })
      } else {
        setFeedback({
          ok: true,
          msg: `Authorized ${provRole.toUpperCase()} account created for ${provEmail}.`,
        })
        setProvName('')
        setProvEmail('')
        setProvDept('')
        setProvPass('')
        router.refresh()
      }
    } catch {
      setFeedback({ ok: false, msg: 'Network error' })
    } finally {
      setProvisioning(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Executive Top KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#718075]">
            {ui.kpis.policies}
          </p>
          <p className="mt-1 text-2xl font-bold text-[#174B2D]">
            {s.active_policies}
            <span className="text-sm font-medium text-[#718075]">
              {' '}
              / {s.total_policies}
            </span>
          </p>
        </div>
        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#718075]">
            {ui.kpis.users}
          </p>
          <p className="mt-1 text-2xl font-bold text-[#174B2D]">
            {s.total_clients}
            <span className="text-sm font-medium text-[#718075]">
              {' '}
              + {s.total_prospects}
            </span>
          </p>
        </div>
        <div className="border border-red-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-red-700">
            {ui.kpis.claims}
          </p>
          <p className="mt-1 text-2xl font-bold text-red-700">
            {s.urgent_claims}
            <span className="text-sm font-medium text-[#718075]">
              {' '}
              / {s.total_claims}
            </span>
          </p>
        </div>
        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#718075]">
            {ui.kpis.complaints}
          </p>
          <p className="mt-1 text-2xl font-bold text-[#176B3A]">
            {s.treated_complaints}
            <span className="text-sm font-medium text-[#718075]">
              {' '}
              / {s.open_complaints + s.treated_complaints}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('access')}
          className="cursor-pointer border border-amber-300 bg-amber-50/70 p-4 text-start transition hover:border-amber-500"
        >
          <p className="text-[11px] font-semibold uppercase text-amber-800">
            {ui.kpis.pendingAuth}
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-800">
            {s.pending_access_requests}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className="cursor-pointer border border-[#C8DFC8] bg-[#EFF7ED] p-4 text-start transition hover:border-[#176B3A]"
        >
          <p className="text-[11px] font-semibold uppercase text-[#176B3A]">
            {ui.kpis.auditEvents}
          </p>
          <p className="mt-1 text-2xl font-bold text-[#174B2D]">
            {s.total_audit_events}
          </p>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#DCE4DC] pb-3">
        {(
          [
            { id: 'analytics' as AdminTab, icon: BarChart3 },
            { id: 'staff' as AdminTab, icon: Activity },
            { id: 'access' as AdminTab, icon: Users },
            { id: 'audit' as AdminTab, icon: History },
          ] as const
        ).map(({ id, icon: Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex cursor-pointer items-center gap-2 border px-4 py-2 text-xs font-bold transition sm:text-sm ${
                active
                  ? 'border-[#174B2D] bg-[#174B2D] text-white'
                  : 'border-[#DCE4DC] bg-white text-[#26392D] hover:border-[#176B3A]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{ui.tabs[id]}</span>
              {id === 'access' && pendingRequests.length > 0 && (
                <span className="bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-[#17251C]">
                  {pendingRequests.length}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {feedback && (
        <div
          className={`border px-4 py-3 text-xs font-semibold ${
            feedback.ok
              ? 'border-[#C8DFC8] bg-[#EFF7ED] text-[#174B2D]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* TAB 1: PLATFORM VISUALIZATIONS */}
      {activeTab === 'analytics' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Policies by GAM Pack Bar Chart */}
          <section className="border border-[#DCE4DC] bg-white p-5">
            <h2 className="text-sm font-bold text-[#174B2D]">
              {ui.packChartTitle}
            </h2>
            <div className="mt-4 space-y-3">
              {overview.policies_by_pack.map((item) => {
                const pct = Math.round((item.count / maxPackCount) * 100)
                return (
                  <div key={item.pack}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#17251C]">
                        {item.pack}
                      </span>
                      <span className="font-bold text-[#176B3A]">
                        {item.count}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 w-full bg-[#EDF2EC]">
                      <div
                        className="h-full bg-[#176B3A] transition-all duration-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Claims by AI Severity + Operations Volume */}
          <div className="space-y-5">
            <section className="border border-[#DCE4DC] bg-white p-5">
              <h2 className="text-sm font-bold text-[#174B2D]">
                {ui.severityChartTitle}
              </h2>
              <div className="mt-4 space-y-3">
                {overview.claims_by_severity.map((row) => {
                  const pct = Math.round((row.count / totalScoredClaims) * 100)
                  return (
                    <div key={row.severity}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#17251C]">
                          {ui.sevLabels[row.severity] || row.severity}
                        </span>
                        <span className="font-bold text-[#26392D]">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 w-full bg-[#EDF2EC]">
                        <div
                          className={`h-full transition-all duration-500 ${
                            SEV_BAR_COLOR[row.severity] || 'bg-[#176B3A]'
                          }`}
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="border border-[#DCE4DC] bg-white p-5">
              <h2 className="text-sm font-bold text-[#174B2D]">
                {ui.opsFunnelTitle}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3">
                  <p className="text-[11px] font-semibold text-[#718075]">
                    Inspections
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#176B3A]">
                    {s.scheduled_inspections}
                  </p>
                </div>
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3">
                  <p className="text-[11px] font-semibold text-[#718075]">
                    Quotes
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#174B2D]">
                    {s.total_quotes}
                  </p>
                </div>
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3">
                  <p className="text-[11px] font-semibold text-[#718075]">
                    Renewals
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#174B2D]">
                    {s.total_renewals}
                  </p>
                </div>
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3">
                  <p className="text-[11px] font-semibold text-[#718075]">
                    Resolution Rate
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#176B3A]">
                    {Math.round((s.treated_complaints / totalComplaints) * 100)}%
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: STAFF ACTIVITY LEADERBOARD */}
      {activeTab === 'staff' && (
        <section className="border border-[#DCE4DC] bg-white p-5">
          <h2 className="text-base font-bold text-[#174B2D]">
            {ui.staffActivityTitle}
          </h2>
          <p className="mt-1 text-xs text-[#617266]">{ui.staffActivitySub}</p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-[#DCE4DC] bg-[#FAFBF9] text-[#617266]">
                  <th className="px-3 py-2.5 text-start font-bold">
                    {ui.colMember}
                  </th>
                  <th className="px-3 py-2.5 text-start font-bold">
                    {ui.colRole}
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    {ui.colTriages}
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    {ui.colInspections}
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    {ui.colDocs}
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    {ui.colReplies}
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    {ui.colTotalActions}
                  </th>
                  <th className="px-3 py-2.5 text-start font-bold">
                    {ui.colLastActive}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EBE5]">
                {overview.staff_activity.map((m) => {
                  const totalScore =
                    m.audit_actions +
                    m.ai_triages +
                    m.inspections_scheduled +
                    m.docs_reviewed +
                    m.complaint_replies
                  const barPct = Math.round((totalScore / maxStaffScore) * 100)
                  return (
                    <tr key={m.user_id} className="hover:bg-[#FAFBF9]">
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#174B2D]">{m.full_name}</p>
                        <p className="text-[11px] text-[#718075]">{m.email}</p>
                        <div className="mt-1.5 h-1.5 w-40 bg-[#EDF2EC]">
                          <div
                            className="h-full bg-[#176B3A]"
                            style={{ width: `${Math.max(4, barPct)}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            m.role === 'admin'
                              ? 'border-[#174B2D] bg-[#174B2D] text-white'
                              : 'border-[#C8DFC8] bg-[#EFF7ED] text-[#176B3A]'
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#17251C]">
                        {m.ai_triages}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#176B3A]">
                        {m.inspections_scheduled}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#17251C]">
                        {m.docs_reviewed}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#17251C]">
                        {m.complaint_replies}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#174B2D]">
                        {m.audit_actions}
                      </td>
                      <td className="px-3 py-3 text-[#617266]">
                        {m.last_activity_at
                          ? new Date(m.last_activity_at).toLocaleString(
                              dateLocale
                            )
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: TEAM & AUTHORIZATIONS */}
      {activeTab === 'access' && (
        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            {/* Pending Approvals */}
            <section className="border border-[#DCE4DC] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#174B2D]">
                <ShieldCheck className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
                <span>
                  {ui.pendingTitle} ({pendingRequests.length})
                </span>
              </h2>

              {pendingRequests.length === 0 ? (
                <p className="mt-3 text-xs text-[#718075]">{ui.noPending}</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-amber-200 bg-amber-50/40 p-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#174B2D]">
                            {req.full_name}
                          </p>
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                              req.requested_role === 'admin'
                                ? 'border-red-300 bg-red-50 text-red-800'
                                : 'border-[#C8DFC8] bg-[#EFF7ED] text-[#176B3A]'
                            }`}
                          >
                            {req.requested_role}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#526258]">
                          {req.email}
                          {req.department ? ` · ${req.department}` : ''}
                          {req.employee_code ? ` · ${req.employee_code}` : ''}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#718075]">
                          {new Date(req.created_at).toLocaleString(dateLocale)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleReview(req.id, 'approved')}
                          className="inline-flex cursor-pointer items-center gap-1 bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{ui.approveBtn}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleReview(req.id, 'rejected')}
                          className="inline-flex cursor-pointer items-center gap-1 border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{ui.rejectBtn}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Active Authorized Team */}
            <section className="border border-[#DCE4DC] bg-white p-5">
              <h2 className="text-sm font-bold text-[#174B2D]">
                {ui.activeTeamTitle} ({overview.staff_activity.length})
              </h2>
              <div className="mt-3 divide-y divide-[#E5EBE5]">
                {overview.staff_activity.map((member) => {
                  const isSelf = member.user_id === currentAdminId
                  return (
                    <div
                      key={member.user_id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#174B2D]">
                            {member.full_name}
                          </p>
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                              member.role === 'admin'
                                ? 'border-[#174B2D] bg-[#174B2D] text-white'
                                : 'border-[#C8DFC8] bg-[#EFF7ED] text-[#176B3A]'
                            }`}
                          >
                            {member.role}
                          </span>
                          {isSelf && (
                            <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#526258]">
                              {ui.youBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#718075]">{member.email}</p>
                      </div>

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={busyId === member.user_id}
                          onClick={() => handleRevoke(member.user_id)}
                          className="cursor-pointer border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {ui.revokeBtn}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Decision History */}
            {decidedRequests.length > 0 && (
              <section className="border border-[#DCE4DC] bg-white p-5">
                <h2 className="text-sm font-bold text-[#174B2D]">
                  {ui.historyTitle}
                </h2>
                <div className="mt-3 divide-y divide-[#E5EBE5] text-xs">
                  {decidedRequests.slice(0, 10).map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <span className="font-bold text-[#174B2D]">
                          {req.full_name}
                        </span>{' '}
                        <span className="text-[#718075]">
                          ({req.email} · {req.requested_role.toUpperCase()})
                        </span>
                      </div>
                      <span className="font-semibold uppercase text-[#526258]">
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Direct Admin Provisioning Card */}
          <section className="h-fit border border-[#DCE4DC] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#174B2D]">
              <UserPlus className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
              <span>{ui.provisionTitle}</span>
            </h2>
            <p className="mt-1 text-xs text-[#617266]">{ui.provisionSub}</p>

            <form onSubmit={handleProvision} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#26392D]">
                  {ui.role}
                </label>
                <select
                  value={provRole}
                  onChange={(e) =>
                    setProvRole(e.target.value as 'staff' | 'admin')
                  }
                  className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
                >
                  <option value="staff">Staff (Conseiller GAM)</option>
                  <option value="admin">Admin (Administrateur GAM)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#26392D]">
                  {ui.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={provName}
                  onChange={(e) => setProvName(e.target.value)}
                  className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#26392D]">
                  {ui.email}
                </label>
                <input
                  type="email"
                  required
                  value={provEmail}
                  onChange={(e) => setProvEmail(e.target.value)}
                  className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#26392D]">
                  {ui.department}
                </label>
                <input
                  type="text"
                  value={provDept}
                  onChange={(e) => setProvDept(e.target.value)}
                  className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#26392D]">
                  {ui.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={provPass}
                  onChange={(e) => setProvPass(e.target.value)}
                  className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
                />
              </div>
              <button
                type="submit"
                disabled={provisioning}
                className="min-h-[40px] w-full bg-[#174B2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#176B3A] disabled:opacity-60"
              >
                {provisioning ? ui.creating : ui.createBtn}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 4: ADMIN-ONLY AUDIT LOGS */}
      {activeTab === 'audit' && (
        <section className="border border-[#DCE4DC] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#174B2D]">
              {ui.auditTitle} ({filteredAudit.length})
            </h2>
            <div className="relative min-w-[260px]">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#89958C]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder={ui.auditSearchPh}
                className="w-full border border-[#DCE4DC] bg-white py-2 pe-3 ps-8 text-xs text-[#17251C]"
              />
            </div>
          </div>

          {filteredAudit.length === 0 ? (
            <p className="mt-6 text-center text-xs text-[#718075]">
              {ui.noAudit}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-[#DCE4DC] bg-[#FAFBF9] text-[#617266]">
                    <th className="px-3 py-2.5 text-start font-bold">
                      {ui.auditColDate}
                    </th>
                    <th className="px-3 py-2.5 text-start font-bold">
                      {ui.auditColActor}
                    </th>
                    <th className="px-3 py-2.5 text-start font-bold">
                      {ui.auditColAction}
                    </th>
                    <th className="px-3 py-2.5 text-start font-bold">
                      {ui.auditColSummary}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EBE5]">
                  {filteredAudit.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFBF9]">
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#617266]">
                        {new Date(log.created_at).toLocaleString(dateLocale)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-bold text-[#174B2D]">
                          {log.actor_name}
                        </span>{' '}
                        <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#526258]">
                          {log.actor_role}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] font-semibold text-[#176B3A]">
                        {log.action_type}
                      </td>
                      <td className="px-3 py-2.5 text-[#17251C]">
                        {log.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
