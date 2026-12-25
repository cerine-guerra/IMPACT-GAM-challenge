import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { CheckCircle2, Plus } from 'lucide-react'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'

export const instant = false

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
  messages: {
    id: string
    sender_type: string
    message: string
    created_at: string
  }[]
  attachments: {
    id: string
    file_name: string
    mime_type: string
    file_size_bytes: number
    created_at: string
  }[]
}

const categoryLabels: Record<string, string> = {
  contract: 'Contrat',
  claim: 'Sinistre',
  payment: 'Paiement',
  customer_service: 'Service client',
  other: 'Autre',
}

const statusLabels: Record<string, string> = {
  received: 'Reçue',
  under_review: 'En cours de traitement',
  awaiting_customer: 'Informations demandées',
  resolved: 'Traitée',
  closed: 'Clôturée',
}

export default async function ComplaintsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('requested_account_type, client_verified_at')
    .eq('id', user.id)
    .maybeSingle()

  if (
    profileError ||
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
    console.error('Complaints retrieval error:', error.message)
  }

  const complaints = (data || []) as Complaint[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="complaints" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            {t('comp.tag')}
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
            {t('comp.title')}
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#718075]">
            {t('comp.sub')}
          </p>
        </section>

        {/* GAM V1 p.5 split: Nouvelle réclamation / Réclamation existante */}
        <section className="mt-7 grid gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/complaints/new"
            className="border-2 border-[#176B3A] bg-[#176B3A] p-6 text-white transition hover:bg-[#174B2D]"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#E7C85B]">
              Nouveau dossier
            </p>
            <h2 className="mt-2 text-xl font-bold">Nouvelle réclamation</h2>
            <p className="mt-2 text-sm text-[#E0EFE2]">
              Ouvrir un nouveau ticket (#GAM-XXXXXX) pour un sujet qui n’a pas
              encore été signalé.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('comp.newBtn')}</span>
            </span>
          </Link>

          <a
            href="#reclamations-existantes"
            className="border-2 border-[#176B3A] bg-white p-6 text-[#174B2D] transition hover:bg-[#EFF7ED]"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Suivi & échanges ({complaints.length})
            </p>
            <h2 className="mt-2 text-xl font-bold">Réclamation existante</h2>
            <p className="mt-2 text-sm text-[#59685E]">
              Sélectionnez un ticket déjà ouvert pour répondre au service client
              ou joindre un document.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-[#176B3A]">
              Consulter mes tickets ↓
            </span>
          </a>
        </section>

        <section id="reclamations-existantes" className="mt-10">
          {error ? (
            <div className="border border-red-200 bg-white p-7">
              <h2 className="font-bold text-red-700">
                Impossible de charger vos réclamations.
              </h2>
              <p className="mt-2 text-sm text-[#718075]">
                Veuillez réessayer ultérieurement.
              </p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="border border-[#DCE4DC] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-lg font-bold text-[#174B2D]">
                Aucune réclamation enregistrée
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718075]">
                Vos réclamations apparaîtront ici après leur soumission.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {complaints.map((complaint) => (
                <article
                  key={complaint.id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                        Référence du ticket
                      </p>
                      <h2 className="mt-1 break-all text-lg font-bold text-[#174B2D]">
                        {complaint.complaint_number}
                      </h2>
                    </div>

                    <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-2.5 py-1 text-xs font-semibold text-[#28613B]">
                      {statusLabels[complaint.status] || complaint.status}
                    </span>
                  </div>

                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                      Objet
                    </p>
                    <h3 className="mt-1 font-bold text-[#174B2D]">
                      {complaint.subject}
                    </h3>
                    <p className="mt-2 text-sm text-[#718075]">
                      Catégorie :{' '}
                      {categoryLabels[complaint.category] || complaint.category}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E5EBE5] pt-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#718075]">Date de dépôt</span>
                      <span className="font-medium">
                        {new Date(complaint.created_at).toLocaleDateString(
                          'fr-FR'
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[#718075]">Numéro de police</span>
                      <span className="font-medium">
                        {complaint.policy_number || 'Non associé'}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[#718075]">
                        Messages / Pièces jointes
                      </span>
                      <span className="font-medium">
                        {complaint.messages?.length || 0} msg ·{' '}
                        {complaint.attachments?.length || 0} doc
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <Link
                      href={`/dashboard/complaints/${complaint.id}`}
                      className="inline-flex w-full items-center justify-center border border-[#176B3A] px-4 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
                    >
                      Consulter le ticket →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
