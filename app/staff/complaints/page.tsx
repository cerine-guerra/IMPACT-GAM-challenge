import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type Complaint = {
  id: string
  complaint_number: string
  customer_name: string
  category: string
  subject: string
  description: string
  status: string
  created_at: string
  policy_number: string | null
  messages: {
    id: string
    sender_type: string
    message: string
    created_at: string
  }[]
  attachments: {
    id: string
    file_name: string
    storage_path: string
    mime_type: string
    file_size_bytes: number
    created_at: string
  }[]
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

const UI: Record<
  Locale,
  {
    title: string
    backStaff: string
    allTitle: string
    allSub: string
    statTotal: string
    statNew: string
    statInProgress: string
    statResolved: string
    loadErr: string
    emptyTitle: string
    emptySub: string
    clientFallback: string
    noPolicy: string
    viewBtn: string
    colRef: string
    colClient: string
    colSubject: string
    colCategory: string
    colStatus: string
    colDate: string
    colAction: string
  }
> = {
  fr: {
    title: 'Gestion des réclamations',
    backStaff: 'Retour à l’espace personnel',
    allTitle: 'Toutes les réclamations',
    allSub: 'Consultez et suivez les réclamations des clients GAM.',
    statTotal: 'Total',
    statNew: 'Nouvelles',
    statInProgress: 'En traitement',
    statResolved: 'Résolues / clôturées',
    loadErr: 'Impossible de charger les réclamations. Veuillez réessayer.',
    emptyTitle: 'Aucune réclamation',
    emptySub: 'Les réclamations des clients apparaîtront ici.',
    clientFallback: 'Client',
    noPolicy: 'Sans contrat associé',
    viewBtn: 'Consulter',
    colRef: 'Référence',
    colClient: 'Client',
    colSubject: 'Objet',
    colCategory: 'Catégorie',
    colStatus: 'Statut',
    colDate: 'Date',
    colAction: 'Action',
  },
  en: {
    title: 'Complaints management',
    backStaff: 'Back to staff portal',
    allTitle: 'All complaints',
    allSub: 'Review and follow up on GAM customer complaints.',
    statTotal: 'Total',
    statNew: 'New',
    statInProgress: 'In progress',
    statResolved: 'Resolved / closed',
    loadErr: 'Unable to load complaints. Please try again.',
    emptyTitle: 'No complaints',
    emptySub: 'Customer complaints will appear here.',
    clientFallback: 'Customer',
    noPolicy: 'No linked policy',
    viewBtn: 'View',
    colRef: 'Reference',
    colClient: 'Customer',
    colSubject: 'Subject',
    colCategory: 'Category',
    colStatus: 'Status',
    colDate: 'Date',
    colAction: 'Action',
  },
  ar: {
    title: 'تسيير الشكاوى',
    backStaff: 'العودة إلى بوابة الموظفين',
    allTitle: 'جميع الشكاوى',
    allSub: 'اطّلع وتابع شكاوى زبائن GAM.',
    statTotal: 'المجموع',
    statNew: 'جديدة',
    statInProgress: 'قيد المعالجة',
    statResolved: 'محلولة / مغلقة',
    loadErr: 'تعذر تحميل الشكاوى. يرجى المحاولة مجدداً.',
    emptyTitle: 'لا توجد شكاوى',
    emptySub: 'ستظهر شكاوى الزبائن هنا.',
    clientFallback: 'زبون',
    noPolicy: 'بدون عقد مرتبط',
    viewBtn: 'عرض',
    colRef: 'المرجع',
    colClient: 'الزبون',
    colSubject: 'الموضوع',
    colCategory: 'الفئة',
    colStatus: 'الحالة',
    colDate: 'التاريخ',
    colAction: 'إجراء',
  },
}

export default async function StaffComplaintsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)
  const statusLabels = STATUS_LABELS[locale]
  const categoryLabels = CATEGORY_LABELS[locale]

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

  const { data, error } = await supabase.rpc('get_staff_complaints')

  if (error) {
    console.error('Staff complaints error:', error.message)
  }

  const complaints = (data || []) as Complaint[]

  const counts = {
    total: complaints.length,
    received: complaints.filter((c) => c.status === 'received').length,
    inProgress: complaints.filter((c) =>
      ['under_review', 'awaiting_customer'].includes(c.status)
    ).length,
    resolved: complaints.filter((c) => ['resolved', 'closed'].includes(c.status))
      .length,
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-sm font-semibold text-[#176B3A]">GAM Assurance</p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#176B3A] hover:underline"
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

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h2 className="text-xl font-bold text-[#174B2D]">{ui.allTitle}</h2>
          <p className="mt-1 text-sm text-[#718075]">{ui.allSub}</p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: ui.statTotal, value: counts.total },
            { label: ui.statNew, value: counts.received },
            { label: ui.statInProgress, value: counts.inProgress },
            { label: ui.statResolved, value: counts.resolved },
          ].map((item) => (
            <div
              key={item.label}
              className="border border-[#DCE4DC] bg-white p-5"
            >
              <p className="text-sm text-[#718075]">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#176B3A]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {error ? (
          <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {ui.loadErr}
          </div>
        ) : complaints.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center">
            <h3 className="font-semibold text-[#174B2D]">{ui.emptyTitle}</h3>
            <p className="mt-2 text-sm text-[#718075]">{ui.emptySub}</p>
          </div>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {complaints.map((complaint) => (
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
                    {complaint.customer_name || ui.clientFallback} ·{' '}
                    {categoryLabels[complaint.category] || complaint.category} ·{' '}
                    {new Date(complaint.created_at).toLocaleDateString(
                      dateLocale
                    )}
                  </p>
                  <Link
                    href={`/staff/complaints/${complaint.id}`}
                    className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 border border-[#176B3A] px-3 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
                  >
                    <span>{ui.viewBtn}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Link>
                </article>
              ))}
            </div>

            <div className="hidden overflow-hidden border border-[#DCE4DC] bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead className="bg-[#FAFBF9] text-xs uppercase text-[#59685E]">
                    <tr>
                      <th className="px-5 py-4 text-start">{ui.colRef}</th>
                      <th className="px-5 py-4 text-start">{ui.colClient}</th>
                      <th className="px-5 py-4 text-start">{ui.colSubject}</th>
                      <th className="px-5 py-4 text-start">{ui.colCategory}</th>
                      <th className="px-5 py-4 text-start">{ui.colStatus}</th>
                      <th className="px-5 py-4 text-start">{ui.colDate}</th>
                      <th className="px-5 py-4 text-start">{ui.colAction}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {complaints.map((complaint) => (
                      <tr key={complaint.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-5 py-4 font-medium text-[#176B3A]">
                          {complaint.complaint_number}
                        </td>
                        <td className="px-5 py-4 text-gray-700">
                          {complaint.customer_name || ui.clientFallback}
                        </td>
                        <td className="max-w-xs px-5 py-4 text-gray-900">
                          <p className="truncate font-medium">
                            {complaint.subject}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {complaint.policy_number || ui.noPolicy}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                          {categoryLabels[complaint.category] ||
                            complaint.category}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-3 py-1 text-xs font-medium text-[#174B2D]">
                            {statusLabels[complaint.status] || complaint.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                          {new Date(complaint.created_at).toLocaleDateString(
                            dateLocale
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <Link
                            href={`/staff/complaints/${complaint.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#176B3A] hover:underline"
                          >
                            <span>{ui.viewBtn}</span>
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
    </main>
  )
}
