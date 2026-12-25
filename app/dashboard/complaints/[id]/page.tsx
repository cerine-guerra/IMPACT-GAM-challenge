import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Download } from 'lucide-react'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'
import ReplyForm from './reply-form'
import AttachmentUpload from './attachment-upload'

export const instant = false

type Message = {
  id: string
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

const CATEGORY_LABELS: Record<Locale, Record<string, string>> = {
  fr: {
    contract: 'Contrat d’assurance',
    claim: 'Gestion d’un sinistre',
    payment: 'Paiement et facturation',
    customer_service: 'Service client',
    other: 'Autre demande',
  },
  en: {
    contract: 'Insurance policy',
    claim: 'Claim handling',
    payment: 'Payment & billing',
    customer_service: 'Customer service',
    other: 'Other request',
  },
  ar: {
    contract: 'عقد التأمين',
    claim: 'تسيير حادث',
    payment: 'الدفع والفوترة',
    customer_service: 'خدمة الزبائن',
    other: 'طلب آخر',
  },
}

const STATUS_LABELS: Record<Locale, Record<string, string>> = {
  fr: {
    received: 'Reçue',
    under_review: 'En cours de traitement',
    awaiting_customer: 'En attente de votre réponse',
    resolved: 'Résolue',
    closed: 'Clôturée',
  },
  en: {
    received: 'Received',
    under_review: 'Under review',
    awaiting_customer: 'Awaiting your reply',
    resolved: 'Resolved',
    closed: 'Closed',
  },
  ar: {
    received: 'مُستلمة',
    under_review: 'قيد المعالجة',
    awaiting_customer: 'بانتظار ردّك',
    resolved: 'تم حلّها',
    closed: 'مغلقة',
  },
}

const UI: Record<
  Locale,
  {
    loadErrTitle: string
    loadErrSub: string
    backList: string
    backMine: string
    reference: string
    emailSentTitle: string
    emailSentDesc: string
    emailFailTitle: string
    emailFailDesc: string
    yourComplaint: string
    submittedOn: string
    relatedPolicy: string
    conversationTitle: string
    noMessages: string
    you: string
    gamSupport: string
    attachmentsTitle: string
    noAttachments: string
    downloadUnavailable: string
    kbUnit: string
    addDocument: string
    addDocumentDesc: string
    closedNoDocs: string
    replyTitle: string
    replyDesc: string
    closedTitle: string
    closedDesc: string
  }
> = {
  fr: {
    loadErrTitle: 'Impossible de charger cette réclamation',
    loadErrSub: 'Veuillez réessayer dans quelques instants.',
    backList: 'Retour aux réclamations',
    backMine: 'Retour à mes réclamations',
    reference: 'Référence',
    emailSentTitle: 'Email de confirmation envoyé',
    emailSentDesc:
      'Un email de confirmation a été envoyé à votre adresse email enregistrée.',
    emailFailTitle: 'Réclamation enregistrée — email non envoyé',
    emailFailDesc:
      'Votre réclamation a bien été enregistrée. Cependant, nous n’avons pas pu envoyer l’email de confirmation. Vous pouvez toujours consulter votre réclamation depuis cet espace.',
    yourComplaint: 'Votre réclamation',
    submittedOn: 'Soumise le',
    relatedPolicy: 'Contrat concerné',
    conversationTitle: 'Échanges avec le service client',
    noMessages:
      'Aucun message pour le moment. Vous pourrez consulter ici les réponses du service client.',
    you: 'Vous',
    gamSupport: 'Service client GAM',
    attachmentsTitle: 'Pièces jointes',
    noAttachments: 'Aucune pièce jointe pour le moment.',
    downloadUnavailable: 'Téléchargement indisponible',
    kbUnit: 'Ko',
    addDocument: 'Ajouter un document',
    addDocumentDesc:
      'Joignez les documents nécessaires au traitement de votre réclamation. Formats acceptés : PDF, JPG, PNG et WEBP. Taille maximale : 10 Mo.',
    closedNoDocs:
      'Cette réclamation est clôturée. L’ajout de nouveaux documents n’est plus disponible.',
    replyTitle: 'Répondre à cette réclamation',
    replyDesc:
      'Ajoutez des informations complémentaires ou répondez aux messages du service client.',
    closedTitle: 'Réclamation clôturée',
    closedDesc:
      'Cette réclamation est clôturée. Vous ne pouvez plus y envoyer de messages.',
  },
  en: {
    loadErrTitle: 'Unable to load this complaint',
    loadErrSub: 'Please try again in a few moments.',
    backList: 'Back to complaints',
    backMine: 'Back to my complaints',
    reference: 'Reference',
    emailSentTitle: 'Confirmation email sent',
    emailSentDesc:
      'A confirmation email has been sent to your registered email address.',
    emailFailTitle: 'Complaint recorded — email not sent',
    emailFailDesc:
      'Your complaint has been safely recorded, but we could not send the confirmation email. You can still track your complaint here.',
    yourComplaint: 'Your complaint',
    submittedOn: 'Submitted on',
    relatedPolicy: 'Related policy',
    conversationTitle: 'Conversation with customer service',
    noMessages:
      'No messages yet. Customer service replies will appear here.',
    you: 'You',
    gamSupport: 'GAM Customer Service',
    attachmentsTitle: 'Attachments',
    noAttachments: 'No attachments yet.',
    downloadUnavailable: 'Download unavailable',
    kbUnit: 'KB',
    addDocument: 'Add a document',
    addDocumentDesc:
      'Attach documents needed to process your complaint. Accepted formats: PDF, JPG, PNG, and WEBP. Max size: 10 MB.',
    closedNoDocs:
      'This complaint is closed. Uploading additional documents is no longer available.',
    replyTitle: 'Reply to this complaint',
    replyDesc:
      'Add additional details or respond to customer service messages.',
    closedTitle: 'Complaint closed',
    closedDesc:
      'This complaint is closed. You can no longer post replies to it.',
  },
  ar: {
    loadErrTitle: 'تعذر تحميل هذه الشكوى',
    loadErrSub: 'يرجى المحاولة مرة أخرى بعد قليل.',
    backList: 'العودة إلى الشكاوى',
    backMine: 'العودة إلى شكاواي',
    reference: 'المرجع',
    emailSentTitle: 'تم إرسال بريد التأكيد',
    emailSentDesc: 'تم إرسال رسالة تأكيد إلى بريدك الإلكتروني المسجل.',
    emailFailTitle: 'تم تسجيل الشكوى — لم يُرسل البريد الإلكتروني',
    emailFailDesc:
      'تم حفظ شكواك بنجاح، غير أننا لم نتمكن من إرسال بريد التأكيد. يمكنك متابعة شكواك دائماً من هذا الفضاء.',
    yourComplaint: 'تفاصيل شكواك',
    submittedOn: 'تاريخ التقديم',
    relatedPolicy: 'العقد المعني',
    conversationTitle: 'المحادثة مع خدمة الزبائن',
    noMessages: 'لا توجد رسائل حتى الآن. ستظهر هنا ردود خدمة الزبائن.',
    you: 'أنت',
    gamSupport: 'خدمة زبائن GAM',
    attachmentsTitle: 'المرفقات',
    noAttachments: 'لا توجد مرفقات حتى الآن.',
    downloadUnavailable: 'التحميل غير متاح',
    kbUnit: 'ك.ب',
    addDocument: 'إضافة وثيقة',
    addDocumentDesc:
      'أرفق الوثائق اللازمة لمعالجة شكواك. الصيغ المقبولة: PDF و JPG و PNG و WEBP. الحد الأقصى للحجم: 10 ميغابايت.',
    closedNoDocs: 'هذه الشكوى مغلقة. لم يعد بالإمكان إضافة وثائق جديدة.',
    replyTitle: 'الرد على هذه الشكوى',
    replyDesc: 'أضف معلومات تكميلية أو ردّ على رسائل خدمة الزبائن.',
    closedTitle: 'الشكوى مغلقة',
    closedDesc: 'هذه الشكوى مغلقة. لا يمكنك إرسال رسائل إضافية إليها.',
  },
}

export default async function ComplaintDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ notification?: string }>
}) {
  await io()

  const { id } = await params
  const { notification } = await searchParams

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)
  const categoryLabels = CATEGORY_LABELS[locale]
  const statusLabels = STATUS_LABELS[locale]

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('requested_account_type, client_verified_at')
    .eq('id', user.id)
    .maybeSingle()

  if (
    !profile ||
    profile.requested_account_type !== 'client' ||
    !profile.client_verified_at
  ) {
    redirect('/dashboard')
  }

  const { data: acknowledgement } = await supabase
    .from('terms_acceptances')
    .select('id')
    .eq('user_id', user.id)
    .eq('document_type', 'legal_reference_acknowledgement')
    .eq('consent_given', true)
    .limit(1)

  if (!acknowledgement || acknowledgement.length === 0) {
    redirect('/register?status=incomplete')
  }

  const { data, error } = await supabase.rpc('get_my_complaints')

  if (error) {
    console.error('Complaint retrieval error:', error.message)

    return (
      <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
        <PortalHeader accountType="client" activePath="complaints" />
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
          <div className="border border-[#DCE4DC] bg-white p-8">
            <h1 className="text-xl font-bold text-[#174B2D]">
              {ui.loadErrTitle}
            </h1>
            <p className="mt-2 text-sm text-[#718075]">{ui.loadErrSub}</p>
            <Link
              href="/dashboard/complaints"
              className="mt-6 inline-block text-sm font-semibold text-[#176B3A] underline"
            >
              {ui.backList}
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const complaints = (data || []) as Complaint[]
  const complaint = complaints.find((item) => item.id === id)

  if (!complaint) {
    notFound()
  }

  const messages = complaint.messages || []

  const attachments = await Promise.all(
    (complaint.attachments || []).map(async (attachment) => {
      const { data: signedData, error: signedError } = await supabase.storage
        .from('complaint-attachments')
        .createSignedUrl(attachment.storage_path, 300, {
          download: attachment.file_name,
        })

      if (signedError) {
        console.error('Attachment signed URL error:', signedError.message)
      }

      return {
        ...attachment,
        signed_url: signedError ? null : signedData.signedUrl,
      }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="complaints" />

      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <Link
          href="/dashboard/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{ui.backMine}</span>
        </Link>

        <header className="mt-6 border-b border-[#DCE4DC] pb-6">
          <p className="text-sm font-semibold text-[#718075]">
            {ui.reference}: {complaint.complaint_number}
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#174B2D]">
            {complaint.subject}
          </h1>

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="border border-[#DCE4DC] bg-white px-3 py-2 text-[#174B2D]">
              {statusLabels[complaint.status] || complaint.status}
            </span>

            <span className="border border-[#DCE4DC] bg-white px-3 py-2 text-[#174B2D]">
              {categoryLabels[complaint.category] || complaint.category}
            </span>
          </div>
        </header>

        {notification === 'sent' && (
          <div className="mt-6 border border-[#C8DCCB] bg-[#EDF5EE] px-5 py-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#176B3A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ui.emailSentTitle}</span>
            </p>
            <p className="mt-1 text-sm text-[#4B5B50]">{ui.emailSentDesc}</p>
          </div>
        )}

        {notification === 'failed' && (
          <div className="mt-6 border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-sm font-semibold text-amber-800">
              {ui.emailFailTitle}
            </p>
            <p className="mt-1 text-sm text-amber-700">{ui.emailFailDesc}</p>
          </div>
        )}

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
          <h2 className="text-lg font-bold text-[#174B2D]">
            {ui.yourComplaint}
          </h2>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#4B5B50]">
            {complaint.description}
          </p>

          <div className="mt-5 border-t border-[#E8EDE8] pt-4 text-xs text-[#718075]">
            <p>
              {ui.submittedOn}:{' '}
              {new Date(complaint.created_at).toLocaleString(dateLocale)}
            </p>

            {complaint.policy_number && (
              <p className="mt-1">
                {ui.relatedPolicy}: {complaint.policy_number}
              </p>
            )}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-[#174B2D]">
            {ui.conversationTitle}
          </h2>

          {messages.length === 0 ? (
            <div className="mt-4 border border-dashed border-[#CBD8CB] bg-white p-6">
              <p className="text-sm text-[#718075]">{ui.noMessages}</p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`border p-5 ${
                    message.sender_type === 'customer'
                      ? 'border-[#DCE4DC] bg-white'
                      : 'border-[#C8DCCB] bg-[#EDF5EE]'
                  }`}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-sm font-bold text-[#174B2D]">
                      {message.sender_type === 'customer'
                        ? ui.you
                        : ui.gamSupport}
                    </p>

                    <p className="text-xs text-[#718075]">
                      {new Date(message.created_at).toLocaleString(dateLocale)}
                    </p>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#4B5B50]">
                    {message.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
          <h2 className="text-lg font-bold text-[#174B2D]">
            {ui.attachmentsTitle}
          </h2>

          {attachments.length === 0 ? (
            <p className="mt-3 text-sm text-[#718075]">{ui.noAttachments}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {attachments.map((attachment) => (
                <li
                  key={attachment.id}
                  className="border-b border-[#E8EDE8] pb-3 text-sm"
                >
                  {attachment.signed_url ? (
                    <a
                      href={attachment.signed_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#176B3A] underline hover:text-[#174B2D]"
                    >
                      <span>{attachment.file_name}</span>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="font-semibold text-[#718075]">
                      {attachment.file_name} — {ui.downloadUnavailable}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-[#718075]">
                    {attachment.mime_type} ·{' '}
                    {(attachment.file_size_bytes / 1024).toFixed(1)} {ui.kbUnit}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {complaint.status !== 'closed' && (
            <>
              <div className="my-5 border-t border-[#E8EDE8]" />

              <h3 className="text-sm font-bold text-[#174B2D]">
                {ui.addDocument}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#718075]">
                {ui.addDocumentDesc}
              </p>

              <AttachmentUpload complaintId={complaint.id} />
            </>
          )}

          {complaint.status === 'closed' && (
            <p className="mt-4 text-sm text-[#718075]">{ui.closedNoDocs}</p>
          )}
        </section>

        {complaint.status !== 'closed' && (
          <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <h2 className="text-lg font-bold text-[#174B2D]">
              {ui.replyTitle}
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {ui.replyDesc}
            </p>

            <ReplyForm complaintId={complaint.id} />
          </section>
        )}

        {complaint.status === 'closed' && (
          <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <h2 className="font-bold text-[#174B2D]">{ui.closedTitle}</h2>
            <p className="mt-2 text-sm text-[#718075]">{ui.closedDesc}</p>
          </section>
        )}
      </div>
    </main>
  )
}
