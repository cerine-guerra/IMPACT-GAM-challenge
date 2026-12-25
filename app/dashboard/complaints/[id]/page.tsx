/* eslint-disable react/no-unescaped-entities */

import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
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

const categoryLabels: Record<string, string> = {
  contract: "Contrat d'assurance",
  claim: "Gestion d'un sinistre",
  payment: 'Paiement et facturation',
  customer_service: 'Service client',
  other: 'Autre demande',
}

const statusLabels: Record<string, string> = {
  received: 'Reçue',
  under_review: 'En cours de traitement',
  awaiting_customer: 'En attente de votre réponse',
  resolved: 'Résolue',
  closed: 'Clôturée',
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
      <main className="min-h-screen bg-[#F4F6F2] px-6 py-12">
        <div className="mx-auto max-w-4xl bg-white p-8">
          <h1 className="text-xl font-bold text-[#174B2D]">
            Impossible de charger cette réclamation
          </h1>

          <p className="mt-2 text-sm text-[#718075]">
            Veuillez réessayer dans quelques instants.
          </p>

          <Link
            href="/dashboard/complaints"
            className="mt-6 inline-block text-sm font-semibold text-[#176B3A] underline"
          >
            Retour aux réclamations
          </Link>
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
      const { data: signedData, error: signedError } =
        await supabase.storage
          .from('complaint-attachments')
          .createSignedUrl(
            attachment.storage_path,
            300,
            { download: attachment.file_name }
          )
  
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
    <main className="min-h-screen bg-[#F4F6F2] px-6 py-10">
      <div className="mx-auto max-w-4xl">

        {/* Navigation */}
        <Link
          href="/dashboard/complaints"
          className="text-sm font-semibold text-[#176B3A] hover:underline"
        >
          ← Retour à mes réclamations
        </Link>

        {/* Complaint header */}
        <header className="mt-6 border-b border-[#DCE4DC] pb-6">
          <p className="text-sm font-semibold text-[#718075]">
            Référence : {complaint.complaint_number}
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#174B2D]">
            {complaint.subject}
          </h1>

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="bg-white px-3 py-2 text-[#174B2D]">
              {statusLabels[complaint.status] || complaint.status}
            </span>

            <span className="bg-white px-3 py-2 text-[#174B2D]">
              {categoryLabels[complaint.category] || complaint.category}
            </span>
          </div>
        </header>
        
        {/* Email notification status */}
        {notification === 'sent' && (
          <div className="mt-6 border border-[#C8DCCB] bg-[#EDF5EE] px-5 py-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#176B3A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Email de confirmation envoyé</span>
            </p>
            <p className="mt-1 text-sm text-[#4B5B50]">
              Un email de confirmation a été envoyé à votre adresse email
              enregistrée.
            </p>
          </div>
        )}

        {notification === 'failed' && (
          <div className="mt-6 border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-sm font-semibold text-amber-800">
              Réclamation enregistrée — email non envoyé
            </p>
            <p className="mt-1 text-sm text-amber-700">
              Votre réclamation a bien été enregistrée. Cependant, nous
              n'avons pas pu envoyer l'email de confirmation.
              Vous pouvez toujours consulter votre réclamation depuis
              cet espace.
            </p>
          </div>
        )}
        {/* Complaint description */}
        <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
          <h2 className="text-lg font-bold text-[#174B2D]">
            Votre réclamation
          </h2>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#4B5B50]">
            {complaint.description}
          </p>

          <div className="mt-5 border-t border-[#E8EDE8] pt-4 text-xs text-[#718075]">
            <p>
              Soumise le :{' '}
              {new Date(complaint.created_at).toLocaleString('fr-FR')}
            </p>

            {complaint.policy_number && (
              <p className="mt-1">
                Contrat concerné : {complaint.policy_number}
              </p>
            )}
          </div>
        </section>

        {/* Conversation history */}
        <section className="mt-8">
          <h2 className="text-lg font-bold text-[#174B2D]">
            Échanges avec le service client
          </h2>

          {messages.length === 0 ? (
            <div className="mt-4 border border-dashed border-[#CBD8CB] bg-white p-6">
              <p className="text-sm text-[#718075]">
                Aucun message pour le moment. Vous pourrez consulter ici les
                réponses du service client.
              </p>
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
                        ? 'Vous'
                        : 'Service client GAM'}
                    </p>

                    <p className="text-xs text-[#718075]">
                      {new Date(message.created_at).toLocaleString('fr-FR')}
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

        {/* Attachments - always visible */}
        <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
          <h2 className="text-lg font-bold text-[#174B2D]">
            Pièces jointes
          </h2>

          {attachments.length === 0 ? (
            <p className="mt-3 text-sm text-[#718075]">
              Aucune pièce jointe pour le moment.
            </p>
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
                      className="font-semibold text-[#176B3A] underline hover:text-[#174B2D]"
                    >
                      {attachment.file_name} ↓
                    </a>
                  ) : (
                    <p className="font-semibold text-[#718075]">
                      {attachment.file_name} — Téléchargement indisponible
                    </p>
                  )}

                  <p className="mt-1 text-xs text-[#718075]">
                    {attachment.mime_type} ·{' '}
                    {(attachment.file_size_bytes / 1024).toFixed(1)} Ko
                  </p>
                </li>
              ))}
            </ul>
          )}

          {complaint.status !== 'closed' && (
            <>
              <div className="my-5 border-t border-[#E8EDE8]" />

              <h3 className="text-sm font-bold text-[#174B2D]">
                Ajouter un document
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#718075]">
                Joignez les documents nécessaires au traitement de votre
                réclamation. Formats acceptés : PDF, JPG, PNG et WEBP.
                Taille maximale : 10 Mo.
              </p>

              <AttachmentUpload complaintId={complaint.id} />
            </>
          )}

          {complaint.status === 'closed' && (
            <p className="mt-4 text-sm text-[#718075]">
              Cette réclamation est clôturée. L'ajout de nouveaux documents
              n'est plus disponible.
            </p>
          )}
        </section>

        {/* Reply form */}
        {complaint.status !== 'closed' && (
          <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <h2 className="text-lg font-bold text-[#174B2D]">
              Répondre à cette réclamation
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              Ajoutez des informations complémentaires ou répondez aux
              messages du service client.
            </p>

            <ReplyForm complaintId={complaint.id} />
          </section>
        )}

        {/* Closed complaint notice */}
        {complaint.status === 'closed' && (
          <section className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <h2 className="font-bold text-[#174B2D]">
              Réclamation clôturée
            </h2>

            <p className="mt-2 text-sm text-[#718075]">
              Cette réclamation est clôturée. Vous ne pouvez plus y envoyer
              de messages.
            </p>
          </section>
        )}

      </div>
    </main>
  )
}