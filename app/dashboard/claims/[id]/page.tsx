
/* eslint-disable react/no-unescaped-entities */

import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'

export const instant = false

type Claim = {
  claim_id: string
  claim_number: string
  policy_number: string
  incident_date: string | null
  vehicle_registration: string | null
  agency_name: string | null
  status: string
  next_step: string | null
  created_at: string
  status_history: {
    status: string
    next_step: string | null
    public_note: string | null
    recorded_at: string
  }[]
}

type PageProps = {
  params: Promise<{
    id: string
  }>
}

function formatDate(date: string | null) {
  if (!date) return 'Non renseignée'

  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
    'fr-FR'
  )
}

export default async function ClaimDetailPage({ params }: PageProps) {
  await io()

  const { id } = await params

  const supabase = await createClient()

  // 1. Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Verify client profile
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

  // 3. Verify legal acknowledgement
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

  // 4. Retrieve only claims accessible to the authenticated customer
  const { data, error } = await supabase.rpc('get_my_claims')

  if (error) {
    console.error('Claim retrieval error:', error.message)

    return (
      <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
        <header className="border-b border-[#E1E8E0] bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
                GAM
              </div>
              <div>
                <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                  IMPACT GAM
                </p>
                <p className="text-xs text-[#718075]">Espace personnel</p>
              </div>
            </div>
          </div>
          <div className="h-1 bg-[#176B3A]" />
        </header>

        <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
          <Link
            href="/dashboard/claims"
            className="inline-flex items-center border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
          >
            ← Retour à mes sinistres
          </Link>

          <section className="mt-8 border border-red-200 bg-white p-7">
            <h1 className="font-bold text-red-700">
              Impossible de charger ce dossier.
            </h1>
            <p className="mt-2 text-sm text-[#718075]">
              Veuillez réessayer ultérieurement.
            </p>
          </section>
        </div>
      </main>
    )
  }

  const claims = (data || []) as Claim[]

  // 5. Find the requested claim inside the authenticated customer's results
  const claim = claims.find((item) => item.claim_id === id)

  if (!claim) {
    notFound()
  }

  const history = claim.status_history || []

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      {/* GAM header */}
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
              GAM
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">Espace personnel</p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="border border-[#D5DED6] px-4 py-2 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
          >
            Retour au tableau de bord
          </Link>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        {/* Back navigation */}
        <Link
          href="/dashboard/claims"
          className="inline-flex items-center border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
        >
          ← Retour à mes sinistres
        </Link>

        {/* Page heading */}
        <section className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            Suivi et accompagnement
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
            Détails du sinistre
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#718075]">
            Retrouvez les informations de votre dossier et consultez
            l'évolution de son traitement.
          </p>
        </section>

        {/* Claim reference and status */}
        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                Numéro de dossier
              </p>
              <h2 className="mt-2 break-all text-xl font-bold text-[#174B2D]">
                {claim.claim_number}
              </h2>
            </div>

            <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#28613B]">
              {claim.status}
            </span>
          </div>

          {/* Claim information */}
          <div className="mt-7 border-t border-[#E5EBE5] pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Informations du sinistre
            </h3>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#89958C]">Numéro de police</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.policy_number}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#89958C]">Date du sinistre</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {formatDate(claim.incident_date)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#89958C]">Immatriculation</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.vehicle_registration || 'Non renseignée'}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#89958C]">Agence</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.agency_name || 'Non renseignée'}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#89958C]">
                  Date d'enregistrement
                </p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {formatDate(claim.created_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Next step */}
          <div className="mt-7 border-t border-[#E5EBE5] pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Prochaine étape
            </h3>

            <div className="mt-3 border border-[#E5EBE5] bg-[#F8FAF7] p-4">
              <p className="text-sm leading-6 text-[#26392D]">
                {claim.next_step || 'Aucune information communiquée.'}
              </p>
            </div>
          </div>
        </section>

        {/* Claim status history */}
        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <div className="border-b border-[#E5EBE5] pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Évolution du dossier
            </p>

            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              Historique du traitement
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              Consultez les différentes mises à jour communiquées concernant
              votre dossier.
            </p>
          </div>

          {history.length === 0 ? (
            <p className="py-8 text-sm text-[#718075]">
              Aucun historique disponible pour le moment.
            </p>
          ) : (
            <div className="pt-7">
              {history.map((entry, index) => (
                <div
                  key={`${claim.claim_id}-${index}`}
                  className="relative border-l-2 border-[#DCE8D9] pb-8 pl-7 last:border-transparent last:pb-0"
                >
                  <span className="absolute -left-[7px] top-0 h-3 w-3 rounded-full border-2 border-white bg-[#6E9E3E] ring-1 ring-[#6E9E3E]" />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#174B2D]">
                      {entry.status}
                    </h3>

                    <span className="text-xs text-[#89958C]">
                      {new Date(entry.recorded_at).toLocaleDateString(
                        'fr-FR'
                      )}
                    </span>
                  </div>

                  {entry.public_note && (
                    <p className="mt-3 text-sm leading-6 text-[#718075]">
                      {entry.public_note}
                    </p>
                  )}

                  {entry.next_step && (
                    <div className="mt-3 border border-[#E5EBE5] bg-[#F4F6F2] p-4">
                      <p className="text-xs font-semibold text-[#6D963F]">
                        Prochaine étape
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#26392D]">
                        {entry.next_step}
                      </p>
                    </div>
                  )}
                </div>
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
