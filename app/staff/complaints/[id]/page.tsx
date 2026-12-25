
import { redirect, notFound } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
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

const statusLabels: Record<string, string> = {
  received: 'Reçue',
  under_review: 'En cours de traitement',
  awaiting_customer: 'En attente du client',
  resolved: 'Résolue',
  closed: 'Clôturée',
}

const categoryLabels: Record<string, string> = {
  contract: 'Contrat',
  claim: 'Sinistre',
  payment: 'Paiement',
  customer_service: 'Service client',
  other: 'Autre',
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  })
}

export default async function StaffComplaintDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()

  const { id } = await params

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: isStaff, error: roleError } =
    await supabase.rpc('is_staff')

  if (roleError || !isStaff) {
    redirect('/dashboard')
  }

  const { data, error } =
    await supabase.rpc('get_staff_complaints')

  if (error) {
    console.error('Staff complaint details error:', error.message)
    throw new Error('Impossible de charger cette réclamation.')
  }

  const complaints = (data || []) as Complaint[]

  const complaint = complaints.find(
    (item) => item.id === id
  )

  if (!complaint) {
    notFound()
  }

  const messages = complaint.messages || []
  const storedAttachments = complaint.attachments || []

  const attachments = await Promise.all(
    storedAttachments.map(async (attachment) => {
      const { data: signedData, error: signedError } =
        await supabase.storage
          .from('complaint-attachments')
          .createSignedUrl(
            attachment.storage_path,
            300,
            { download: attachment.file_name }
          )

      if (signedError) {
        console.error(
          'Staff attachment URL error:',
          signedError.message
        )
      }

      return {
        ...attachment,
        signed_url: signedError ? null : signedData.signedUrl,
      }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2]">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-semibold text-[#176B3A]">
              GAM Assurance
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Détail de la réclamation
            </h1>
          </div>

          <Link
            href="/staff/complaints"
            className="text-sm font-medium text-[#176B3A] hover:underline"
          >
            ← Toutes les réclamations
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Complaint header */}
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#176B3A]">
                {complaint.complaint_number}
              </p>
              <h2 className="mt-2 text-xl font-bold text-gray-900">
                {complaint.subject}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Créée le {formatDate(complaint.created_at)}
              </p>
            </div>

            <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700">
              {statusLabels[complaint.status] || complaint.status}
            </span>
          </div>

          <div className="mt-6 grid gap-5 border-t border-gray-100 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Client
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {complaint.customer_name || 'Client'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Numéro de contrat
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {complaint.policy_number || 'Non renseigné'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Catégorie
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {categoryLabels[complaint.category] || complaint.category}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Dernière mise à jour
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {formatDate(complaint.updated_at)}
              </p>
            </div>
          </div>
        </section>

        {/* Complaint description */}
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="text-lg font-bold text-gray-900">
            Description de la réclamation
          </h3>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-700">
            {complaint.description}
          </p>
        </section>

        <StaffStatusForm
           complaintId={complaint.id}
           currentStatus={complaint.status}
        />

        {/* Conversation */}
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="text-lg font-bold text-gray-900">
            Historique des échanges
          </h3>

          {messages.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              Aucun message pour le moment.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-lg p-4 ${
                    message.sender_type === 'staff'
                      ? 'border border-[#DCE9DE] bg-[#F3F8F3]'
                      : 'border border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {message.sender_type === 'staff'
                        ? 'Personnel GAM'
                        : 'Client'}
                    </p>
                    <p className="text-xs text-gray-500">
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

          {complaint.status !== 'closed' && (
            <StaffAttachmentUpload complaintId={complaint.id} />
          )}
        </section>

        {complaint.status !== 'closed' && (
           <StaffReplyForm complaintId={complaint.id} />
        )}

        {/* Attachments */}
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="text-lg font-bold text-gray-900">
            Pièces jointes
          </h3>

          {attachments.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              Aucune pièce jointe.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {attachment.file_name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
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
                      className="text-sm font-semibold text-[#176B3A] hover:underline"
                    >
                      Télécharger →
                    </a>
                  ) : (
                    <span className="text-xs text-red-600">
                      Téléchargement indisponible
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
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-600">
            Cette réclamation a été clôturée le{' '}
            {formatDate(complaint.closed_at)}.
          </div>
        )}
      </div>
    </main>
  )
}
