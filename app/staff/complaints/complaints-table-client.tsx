'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Search, UserCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

export type StaffComplaintItem = {
  id: string
  complaint_number: string
  customer_name: string
  assigned_to: string | null
  assigned_staff_name: string | null
  category: string
  subject: string
  description: string
  status: string
  created_at: string
  policy_number: string | null
}

const STATUS_LABELS: Record<Locale, Record<string, string>> = {
  fr: {
    received: 'Reçue',
    under_review: 'En cours de traitement',
    awaiting_customer: 'En attente du client',
    resolved: 'Résolue',
    closed: 'Clôturée',
  },
  en: {
    received: 'Received',
    under_review: 'Under review',
    awaiting_customer: 'Awaiting customer',
    resolved: 'Resolved',
    closed: 'Closed',
  },
  ar: {
    received: 'مُستلمة',
    under_review: 'قيد المعالجة',
    awaiting_customer: 'بانتظار الزبون',
    resolved: 'تم حلّها',
    closed: 'مغلقة',
  },
}

const CATEGORY_LABELS: Record<Locale, Record<string, string>> = {
  fr: {
    contract: 'Contrat',
    claim: 'Sinistre',
    payment: 'Paiement',
    customer_service: 'Service client',
    other: 'Autre',
  },
  en: {
    contract: 'Policy',
    claim: 'Claim',
    payment: 'Payment',
    customer_service: 'Customer service',
    other: 'Other',
  },
  ar: {
    contract: 'عقد',
    claim: 'حادث',
    payment: 'دفع',
    customer_service: 'خدمة الزبائن',
    other: 'أخرى',
  },
}

const COPY: Record<
  Locale,
  {
    statTotal: string
    statNew: string
    statInProgress: string
    statResolved: string
    searchPlaceholder: string
    allStatuses: string
    allCategories: string
    assignAll: string
    assignMine: string
    assignUnassigned: string
    emptyTitle: string
    emptySub: string
    clientFallback: string
    noPolicy: string
    unassigned: string
    assignMe: string
    assigning: string
    viewBtn: string
    colRef: string
    colClient: string
    colSubject: string
    colCategory: string
    colStatus: string
    colAssignee: string
    colDate: string
    colAction: string
  }
> = {
  fr: {
    statTotal: 'Total',
    statNew: 'Nouvelles',
    statInProgress: 'En traitement',
    statResolved: 'Résolues / clôturées',
    searchPlaceholder: 'Rechercher par référence, client, objet ou police...',
    allStatuses: 'Tous les statuts',
    allCategories: 'Toutes les catégories',
    assignAll: 'Toutes affectations',
    assignMine: 'Mes tickets',
    assignUnassigned: 'Non assignés',
    emptyTitle: 'Aucune réclamation trouvée',
    emptySub: 'Modifiez vos filtres ou attendez de nouvelles demandes.',
    clientFallback: 'Client',
    noPolicy: 'Sans contrat associé',
    unassigned: 'Non assigné',
    assignMe: 'Prendre en charge',
    assigning: '...',
    viewBtn: 'Consulter',
    colRef: 'Référence',
    colClient: 'Client',
    colSubject: 'Objet',
    colCategory: 'Catégorie',
    colStatus: 'Statut',
    colAssignee: 'Responsable',
    colDate: 'Date',
    colAction: 'Action',
  },
  en: {
    statTotal: 'Total',
    statNew: 'New',
    statInProgress: 'In progress',
    statResolved: 'Resolved / closed',
    searchPlaceholder: 'Search by reference, customer, subject, or policy...',
    allStatuses: 'All statuses',
    allCategories: 'All categories',
    assignAll: 'All assignments',
    assignMine: 'My tickets',
    assignUnassigned: 'Unassigned',
    emptyTitle: 'No complaints found',
    emptySub: 'Try clearing your filters or wait for new tickets.',
    clientFallback: 'Customer',
    noPolicy: 'No linked policy',
    unassigned: 'Unassigned',
    assignMe: 'Assign to me',
    assigning: '...',
    viewBtn: 'View',
    colRef: 'Reference',
    colClient: 'Customer',
    colSubject: 'Subject',
    colCategory: 'Category',
    colStatus: 'Status',
    colAssignee: 'Assignee',
    colDate: 'Date',
    colAction: 'Action',
  },
  ar: {
    statTotal: 'المجموع',
    statNew: 'جديدة',
    statInProgress: 'قيد المعالجة',
    statResolved: 'محلولة / مغلقة',
    searchPlaceholder: 'بحث بالمرجع، اسم الزبون، الموضوع أو رقم العقد...',
    allStatuses: 'جميع الحالات',
    allCategories: 'جميع الفئات',
    assignAll: 'جميع التعيينات',
    assignMine: 'تذاكري',
    assignUnassigned: 'غير معيّنة',
    emptyTitle: 'لم يتم العثور على شكاوى',
    emptySub: 'عدّل خيارات التصفية أو انتظر ورود تذاكر جديدة.',
    clientFallback: 'زبون',
    noPolicy: 'بدون عقد مرتبط',
    unassigned: 'غير معيّن',
    assignMe: 'التكفل بها',
    assigning: '...',
    viewBtn: 'عرض',
    colRef: 'المرجع',
    colClient: 'الزبون',
    colSubject: 'الموضوع',
    colCategory: 'الفئة',
    colStatus: 'الحالة',
    colAssignee: 'المكلف',
    colDate: 'التاريخ',
    colAction: 'إجراء',
  },
}

export default function ComplaintsTableClient({
  initialComplaints,
  currentStaffId,
}: {
  initialComplaints: StaffComplaintItem[]
  currentStaffId: string
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const dateLocale = getDateLocale(locale)
  const statusLabels = STATUS_LABELS[locale]
  const categoryLabels = CATEGORY_LABELS[locale]

  const [complaints, setComplaints] = useState(initialComplaints)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [assigningId, setAssigningId] = useState<string | null>(null)

  const counts = useMemo(
    () => ({
      total: complaints.length,
      received: complaints.filter((x) => x.status === 'received').length,
      inProgress: complaints.filter((x) =>
        ['under_review', 'awaiting_customer'].includes(x.status)
      ).length,
      resolved: complaints.filter((x) =>
        ['resolved', 'closed'].includes(x.status)
      ).length,
    }),
    [complaints]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return complaints.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false
      if (categoryFilter && item.category !== categoryFilter) return false
      if (assigneeFilter === 'mine' && item.assigned_to !== currentStaffId)
        return false
      if (assigneeFilter === 'unassigned' && item.assigned_to !== null)
        return false
      if (!q) return true
      return (
        item.complaint_number.toLowerCase().includes(q) ||
        (item.customer_name || '').toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.policy_number || '').toLowerCase().includes(q)
      )
    })
  }, [
    complaints,
    search,
    statusFilter,
    categoryFilter,
    assigneeFilter,
    currentStaffId,
  ])

  async function assignToMe(complaintId: string) {
    setAssigningId(complaintId)
    const supabase = createClient()
    const { error } = await supabase.rpc('staff_assign_complaint', {
      p_complaint_id: complaintId,
      p_assignee_id: currentStaffId,
    })
    setAssigningId(null)
    if (!error) {
      setComplaints((prev) =>
        prev.map((item) =>
          item.id === complaintId
            ? {
                ...item,
                assigned_to: currentStaffId,
                assigned_staff_name:
                  locale === 'ar' ? 'أنت' : locale === 'en' ? 'You' : 'Moi',
              }
            : item
        )
      )
      router.refresh()
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: c.statTotal, value: counts.total },
          { label: c.statNew, value: counts.received },
          { label: c.statInProgress, value: counts.inProgress },
          { label: c.statResolved, value: counts.resolved },
        ].map((item) => (
          <div
            key={item.label}
            className="border border-[#DCE4DC] bg-white p-5"
          >
            <p className="text-xs text-[#718075] sm:text-sm">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#176B3A] sm:text-3xl">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="grid gap-3 border border-[#DCE4DC] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#89958C]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.searchPlaceholder}
            className="w-full border border-[#D5DED6] bg-white py-2.5 pe-3 ps-9 text-xs outline-none focus:border-[#176B3A]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#D5DED6] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#176B3A]"
        >
          <option value="">{c.allStatuses}</option>
          {Object.entries(statusLabels).map(([val, lbl]) => (
            <option key={val} value={val}>
              {lbl}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-[#D5DED6] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#176B3A]"
        >
          <option value="">{c.allCategories}</option>
          {Object.entries(categoryLabels).map(([val, lbl]) => (
            <option key={val} value={val}>
              {lbl}
            </option>
          ))}
        </select>

        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="border border-[#D5DED6] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#176B3A]"
        >
          <option value="">{c.assignAll}</option>
          <option value="mine">{c.assignMine}</option>
          <option value="unassigned">{c.assignUnassigned}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[#DCE4DC] bg-white p-10 text-center">
          <h3 className="font-semibold text-[#174B2D]">{c.emptyTitle}</h3>
          <p className="mt-2 text-sm text-[#718075]">{c.emptySub}</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((complaint) => (
              <article
                key={`mobile-${complaint.id}`}
                className="border border-[#DCE4DC] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#176B3A]">
                    {complaint.complaint_number}
                  </p>
                  <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-2.5 py-0.5 text-xs font-medium text-[#174B2D]">
                    {statusLabels[complaint.status] || complaint.status}
                  </span>
                </div>
                <p className="mt-2 font-semibold text-[#17251C]">
                  {complaint.subject}
                </p>
                <p className="mt-1 text-xs text-[#718075]">
                  {complaint.customer_name || c.clientFallback} ·{' '}
                  {categoryLabels[complaint.category] || complaint.category} ·{' '}
                  {new Date(complaint.created_at).toLocaleDateString(dateLocale)}
                </p>
                <div className="mt-3 flex gap-2">
                  {complaint.assigned_to !== currentStaffId && (
                    <button
                      type="button"
                      disabled={assigningId === complaint.id}
                      onClick={() => assignToMe(complaint.id)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 border border-[#D5DED6] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#174B2D]"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {assigningId === complaint.id ? c.assigning : c.assignMe}
                      </span>
                    </button>
                  )}
                  <Link
                    href={`/staff/complaints/${complaint.id}`}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 border border-[#176B3A] px-3 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
                  >
                    <span>{c.viewBtn}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden border border-[#DCE4DC] bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-[#FAFBF9] text-xs uppercase text-[#59685E]">
                  <tr>
                    <th className="px-4 py-4 text-start">{c.colRef}</th>
                    <th className="px-4 py-4 text-start">{c.colClient}</th>
                    <th className="px-4 py-4 text-start">{c.colSubject}</th>
                    <th className="px-4 py-4 text-start">{c.colCategory}</th>
                    <th className="px-4 py-4 text-start">{c.colStatus}</th>
                    <th className="px-4 py-4 text-start">{c.colAssignee}</th>
                    <th className="px-4 py-4 text-start">{c.colDate}</th>
                    <th className="px-4 py-4 text-start">{c.colAction}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filtered.map((complaint) => (
                    <tr key={complaint.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-[#176B3A]">
                        {complaint.complaint_number}
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {complaint.customer_name || c.clientFallback}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-gray-900">
                        <p className="truncate font-medium">
                          {complaint.subject}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {complaint.policy_number || c.noPolicy}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-gray-600">
                        {categoryLabels[complaint.category] ||
                          complaint.category}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-2.5 py-1 text-xs font-medium text-[#174B2D]">
                          {statusLabels[complaint.status] || complaint.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs">
                        {complaint.assigned_staff_name ? (
                          <span className="font-medium text-[#174B2D]">
                            {complaint.assigned_staff_name}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={assigningId === complaint.id}
                            onClick={() => assignToMe(complaint.id)}
                            className="inline-flex items-center gap-1 border border-[#D5DED6] px-2 py-1 text-[11px] font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
                          >
                            <UserCheck
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>
                              {assigningId === complaint.id
                                ? c.assigning
                                : c.assignMe}
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-600">
                        {new Date(complaint.created_at).toLocaleDateString(
                          dateLocale
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <Link
                          href={`/staff/complaints/${complaint.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#176B3A] hover:underline"
                        >
                          <span>{c.viewBtn}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 rtl:rotate-180"
                            aria-hidden="true"
                          />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
