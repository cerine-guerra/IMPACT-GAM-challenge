import { redirect, notFound } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft, Download } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'
import StaffReplyForm from './staff-reply-form'
import StaffStatusForm from './staff-status-form'
import StaffAttachmentUpload from './staff-attachment-upload'

export const instant = false

type Message = {
  id: string
  sender_id: string | null
  sender_type: 'customer' | 'staff'
  message: string
  created_at: string
}

type Attachment = {
  id: string
  file_name: string
  storage_path: string
  mime_type: string
  file_size_bytes: number
  created_at: string
}

type Complaint = {
  id: string
  complaint_number: string
  customer_name: string
  user_id: string
  category: string
  subject: string
  description: string
  status: string
  created_at: string
  updated_at: string
  closed_at: string | null
  policy_number: string | null
  messages: Message[]
  attachments: Attachment[]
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
    pageTitle: string
    allComplaints: string
    createdOn: (d: string) => string
    clientLabel: string
    clientFallback: string
    policyNumber: string
    notProvided: string
    categoryLabel: string
    lastUpdated: string
    descTitle: string
    historyTitle: string
    noMessages: string
    staffLabel: string
    attachmentsTitle: string
    noAttachments: string
    download: string
    downloadUnavailable: string
    closedOn: (d: string) => string
    loadErr: string
  }
> = {
  fr: {
    pageTitle: 'Détail de la réclamation',
    allComplaints: 'Toutes les réclamations',
    createdOn: (d) => `Créée le ${d}`,
    clientLabel: 'Client',
    clientFallback: 'Client',
    policyNumber: 'Numéro de contrat',
    notProvided: 'Non renseigné',
    categoryLabel: 'Catégorie',
    lastUpdated: 'Dernière mise à jour',
    descTitle: 'Description de la réclamation',
    historyTitle: 'Historique des échanges',
    noMessages: 'Aucun message pour le moment.',
    staffLabel: 'Personnel GAM',
    attachmentsTitle: 'Pièces jointes',
    noAttachments: 'Aucune pièce jointe.',
    download: 'Télécharger',
    downloadUnavailable: 'Téléchargement indisponible',
    closedOn: (d) => `Cette réclamation a été clôturée le ${d}.`,
    loadErr: 'Impossible de charger cette réclamation.',
  },
  en: {
    pageTitle: 'Complaint details',
    allComplaints: 'All complaints',
    createdOn: (d) => `Created on ${d}`,
    clientLabel: 'Customer',
    clientFallback: 'Customer',
    policyNumber: 'Policy number',
    notProvided: 'Not provided',
    categoryLabel: 'Category',
    lastUpdated: 'Last updated',
    descTitle: 'Complaint description',
    historyTitle: 'Message history',
    noMessages: 'No messages yet.',
    staffLabel: 'GAM Staff',
    attachmentsTitle: 'Attachments',
    noAttachments: 'No attachments.',
    download: 'Download',
    downloadUnavailable: 'Download unavailable',
    closedOn: (d) => `This complaint was closed on ${d}.`,
    loadErr: 'Unable to load this complaint.',
  },
  ar: {
    pageTitle: 'تفاصيل الشكوى',
    allComplaints: 'جميع الشكاوى',
    createdOn: (d) => `أُنشئت بتاريخ ${d}`,
    clientLabel: 'الزبون',
    clientFallback: 'زبون',
    policyNumber: 'رقم العقد',
    notProvided: 'غير محدد',
    categoryLabel: 'الفئة',
    lastUpdated: 'آخر تحديث',
    descTitle: 'وصف الشكوى',
    historyTitle: 'سجل المحادثات',
    noMessages: 'لا توجد رسائل حتى الآن.',
    staffLabel: 'موظف GAM',
    attachmentsTitle: 'المرفقات',
    noAttachments: 'لا توجد مرفقات.',
    download: 'تحميل',
    downloadUnavailable: 'التحميل غير متاح',
    closedOn: (d) => `أُغلقت هذه الشكوى بتاريخ ${d}.`,
    loadErr: 'تعذر تحميل هذه الشكوى.',
  },
}

export default async function StaffComplaintDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()

  const { id } = await params
  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)
  const statusLabels = STATUS_LABELS[locale]
  const categoryLabels = CATEGORY_LABELS[locale]

  const formatDate = (date: string) =>
    new Date(date).toLocaleString(dateLocale, {
      dateStyle: 'long',
      timeStyle: 'short',
    })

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
    console.error('Staff complaint details error:', error.message)
    throw new Error(ui.loadErr)
  }

  const complaints = (data || []) as Complaint[]
  const complaint = complaints.find((item) => item.id === id)

  if (!complaint) {
    notFound()
  }

  const messages = complaint.messages || []
  const storedAttachments = complaint.attachments || []

  const attachments = await Promise.all(
    storedAttachments.map(async (attachment) => {
      const { data: signedData, error: signedError } = await supabase.storage
        .from('complaint-attachments')
        .createSignedUrl(attachment.storage_path, 300, {
          download: attachment.file_name,
        })

      if (signedError) {
        console.error('Staff attachment URL error:', signedError.message)
      }

      return {
        ...attachment,
        signed_url: signedError ? null : signedData.signedUrl,
      }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-sm font-semibold text-[#176B3A]">GAM Assurance</p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.pageTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff/complaints"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#176B3A] hover:underline"
            >
              <ArrowLeft
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
              <span>{ui.allComplaints}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <section className="border border-[#DCE4DC] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#176B3A]">
                {complaint.complaint_number}
              </p>
              <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
                {complaint.subject}
              </h2>
              <p className="mt-2 text-sm text-[#718075]">
                {ui.createdOn(formatDate(complaint.created_at))}
              </p>
            </div>

            <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-4 py-2 text-sm font-semibold text-[#174B2D]">
              {statusLabels[complaint.status] || complaint.status}
            </span>
          </div>

          <div className="mt-6 grid gap-5 border-t border-gray-100 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase text-[#718075]">
                {ui.clientLabel}
              </p>
              <p className="mt-1 font-semibold text-[#17251C]">
                {complaint.customer_name || ui.clientFallback}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-[#718075]">
                {ui.policyNumber}
              </p>
              <p className="mt-1 font-semibold text-[#17251C]">
                {complaint.policy_number || ui.notProvided}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-[#718075]">
                {ui.categoryLabel}
              </p>
              <p className="mt-1 font-semibold text-[#17251C]">
                {categoryLabels[complaint.category] || complaint.category}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-[#718075]">
                {ui.lastUpdated}
              </p>
              <p className="mt-1 font-semibold text-[#17251C]">
                {formatDate(complaint.updated_at)}
              </p>
            </div>
          </div>
        </section>

        <section className="border border-[#DCE4DC] bg-white p-6">
          <h3 className="text-lg font-bold text-[#174B2D]">{ui.descTitle}</h3>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-700">
            {complaint.description}
          </p>
        </section>

        <StaffStatusForm
          complaintId={complaint.id}
          currentStatus={complaint.status}
        />

        <section className="border border-[#DCE4DC] bg-white p-6">
          <h3 className="text-lg font-bold text-[#174B2D]">
            {ui.historyTitle}
          </h3>

          {messages.length === 0 ? (
            <p className="mt-4 text-sm text-[#718075]">{ui.noMessages}</p>
          ) : (
            <div className="mt-5 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`p-4 ${
                    message.sender_type === 'staff'
                      ? 'border border-[#DCE9DE] bg-[#F3F8F3]'
                      : 'border border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-sm font-semibold text-[#174B2D]">
                      {message.sender_type === 'staff'
                        ? ui.staffLabel
                        : ui.clientFallback}
                    </p>
                    <p className="text-xs text-[#718075]">
                      {formatDate(message.created_at)}
                    </p>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {message.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {complaint.status !== 'closed' && (
          <StaffReplyForm complaintId={complaint.id} />
        )}

        <section className="border border-[#DCE4DC] bg-white p-6">
          <h3 className="text-lg font-bold text-[#174B2D]">
            {ui.attachmentsTitle}
          </h3>

          {attachments.length === 0 ? (
            <p className="mt-4 text-sm text-[#718075]">{ui.noAttachments}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-gray-200 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#17251C]">
                      {attachment.file_name}
                    </p>
                    <p className="mt-1 text-xs text-[#718075]">
                      {(attachment.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                      {' · '}
                      {attachment.mime_type}
                    </p>
                  </div>

                  {attachment.signed_url ? (
                    <a
                      href={attachment.signed_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
                    >
                      <span>{ui.download}</span>
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-red-600">
                      {ui.downloadUnavailable}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {complaint.status !== 'closed' && (
            <StaffAttachmentUpload complaintId={complaint.id} />
          )}
        </section>

        {complaint.closed_at && (
          <div className="border border-[#DCE4DC] bg-white p-5 text-sm text-[#718075]">
            {ui.closedOn(formatDate(complaint.closed_at))}
          </div>
        )}
      </div>
    </main>
  )
}
