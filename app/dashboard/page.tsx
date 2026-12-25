

/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import RenewalInfoModal from './renewal-info-modal'

export const instant = false

async function logout() {
  'use server'

  const supabase = await createClient()

  await supabase.auth.signOut()

  redirect('/login')
}

function getPolicyRenewalInfo(
  expiryDate: string | null,
  contractStatus: string | null
) {
  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const getPart = (type: string) =>
    todayParts.find((part) => part.type === type)?.value ?? ''

  const today = Date.UTC(
    Number(getPart('year')),
    Number(getPart('month')) - 1,
    Number(getPart('day'))
  )

  let daysRemaining: number | null = null

  if (expiryDate) {
    const [year, month, day] = expiryDate.split('-').map(Number)

    const expiry = Date.UTC(year, month - 1, day)

    daysRemaining = Math.round(
      (expiry - today) / (1000 * 60 * 60 * 24)
    )
  }

  const sourceStatus = contractStatus?.trim() || ''

  let label = sourceStatus || 'Statut non renseigné'
  let color = 'border-gray-200 bg-gray-50 text-gray-600'

  if (sourceStatus === 'Résilié') {
    label = 'Résilié'
    color = 'border-red-200 bg-red-50 text-red-700'
  } else if (sourceStatus === 'Suspendu') {
    label = 'Suspendu'
    color = 'border-orange-200 bg-orange-50 text-orange-700'
  } else if (daysRemaining !== null && daysRemaining < 0) {
    label = 'Expiré'
    color = 'border-red-200 bg-red-50 text-red-700'
  } else if (sourceStatus === 'À renouveler') {
    label = 'À renouveler'
    color = 'border-amber-200 bg-amber-50 text-amber-700'
  } else if (daysRemaining !== null && daysRemaining <= 10) {
    label = 'Expire bientôt'
    color = 'border-amber-200 bg-amber-50 text-amber-700'
  } else if (sourceStatus === 'Actif') {
    label = 'En vigueur'
    color = 'border-green-200 bg-green-50 text-green-700'
  }

  let countdown = 'Date d’expiration inconnue'

  if (daysRemaining !== null) {
    if (daysRemaining < 0) {
      const days = Math.abs(daysRemaining)
      countdown = `Expiré depuis ${days} jour${days > 1 ? 's' : ''}`
    } else if (daysRemaining === 0) {
      countdown = 'Expire aujourd’hui'
    } else if (daysRemaining === 1) {
      countdown = 'Expire demain'
    } else {
      countdown = `Expire dans ${daysRemaining} jours`
    }
  }

  return {
    label,
    color,
    countdown,
    daysRemaining,
  }
}

export default async function DashboardPage() {
  await io()

  const supabase = await createClient()

  // 1. Verify the authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Retrieve the user's profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(
      'first_name, last_name, requested_account_type, client_verified_at'
    )
    .eq('id', user.id)
    .maybeSingle()

  if (profileError || !profile) {
    redirect('/register?status=incomplete')
  }

  // 3. Check the legal reference acknowledgement
  const { data: acknowledgements, error: acknowledgementError } =
    await supabase
      .from('terms_acceptances')
      .select('id')
      .eq('user_id', user.id)
      .eq('document_type', 'legal_reference_acknowledgement')
      .eq('consent_given', true)
      .limit(1)

  if (
    acknowledgementError ||
    !acknowledgements ||
    acknowledgements.length === 0
  ) {
    redirect('/register?status=incomplete')
  }

  // 4. Retrieve linked policies for clients only
  let policies: {
    policy_number: string
    agency_name: string | null
    start_date: string | null
    expiry_date: string | null
    contract_type: string | null
    insurance_pack: string | null
    contract_status: string | null
    payment_mode: string | null
    premium_dzd: number | null
    vehicle_make: string | null
    vehicle_model: string | null
    vehicle_registration: string | null
  }[] = []

  if (profile.requested_account_type === 'client') {
    if (!profile.client_verified_at) {
      redirect('/register?status=incomplete')
    }

    const { data, error } = await supabase.rpc(
      'get_my_linked_policies'
    )

    if (error || !data || data.length === 0) {
      redirect('/register?status=incomplete')
    }

    policies = data
  } else if (profile.requested_account_type !== 'prospect') {
    redirect('/register?status=incomplete')
  }

  const fullName =
    [profile.first_name, profile.last_name]
      .filter(Boolean)
      .join(' ') || 'Utilisateur'

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">

      {/* Header */}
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
              <p className="text-xs text-[#718075]">
                Espace personnel
              </p>
            </div>
          </div>

          <form action={logout}>
            <button
              type="submit"
              className="border border-[#D5DED6] px-4 py-2 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
            >
              Déconnexion
            </button>
          </form>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      {/* Dashboard content */}
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">

        {/* Welcome section */}
        <section className="border border-[#DCE4DC] bg-white p-7 shadow-[0_8px_30px_rgba(23,75,45,0.04)]">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            Tableau de bord
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
            Bonjour, {fullName}.
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#718075]">
            Bienvenue dans votre espace personnel Impact GAM.
          </p>

          <div className="mt-5 inline-flex border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-2 text-xs font-semibold text-[#28613B]">
            {profile.requested_account_type === 'client'
              ? 'Compte client vérifié'
              : 'Compte prospect'}
          </div>
        </section>

        {profile.requested_account_type === 'client' ? (
          <section className="mt-8">

            {/* Claims navigation */}
            <div className="mb-5 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-[#174B2D]">
                    Suivi de mes sinistres
                  </h2>

                  <p className="mt-1 text-sm text-[#718075]">
                    Consultez vos dossiers, leur avancement et les prochaines étapes.
                  </p>
                </div>

                <Link
                  href="/dashboard/claims"
                  className="inline-flex items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
                >
                  Consulter mes sinistres →
                </Link>
              </div>
            </div>

            {/* Complaints navigation */}
            <div className="mb-7 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-[#174B2D]">
                    Mes réclamations
                  </h2>

                  <p className="mt-1 text-sm text-[#718075]">
                    Déposez une réclamation et échangez avec notre service client.
                  </p>
                </div>

                <Link
                  href="/dashboard/complaints"
                  className="inline-flex items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
                >
                  Consulter mes réclamations →
                </Link>
              </div>
            </div>

            {/* Insurance policies */}
            <div className="mb-5">
              <h2 className="text-xl font-bold text-[#174B2D]">
                Mes contrats
              </h2>

              <p className="mt-1 text-sm text-[#718075]">
                Informations relatives à vos contrats liés à votre compte.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {policies.map((policy) => {
                const renewal = getPolicyRenewalInfo(
                  policy.expiry_date,
                  policy.contract_status
                )

                return (
                  <article
                    key={policy.policy_number}
                    className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                          Numéro de police
                        </p>

                        <h3 className="mt-1 text-lg font-bold text-[#174B2D]">
                          {policy.policy_number}
                        </h3>
                      </div>

                      <span
                        className={`border px-2 py-1 text-xs font-semibold ${renewal.color}`}
                      >
                        {renewal.label}
                      </span>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-[#E5EBE5] pt-4 text-sm">

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Type de contrat
                        </span>

                        <span className="text-right font-medium text-[#26392D]">
                          {policy.contract_type || '—'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Formule
                        </span>

                        <span className="text-right font-medium text-[#26392D]">
                          {policy.insurance_pack || '—'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Agence
                        </span>

                        <span className="text-right font-medium text-[#26392D]">
                          {policy.agency_name || '—'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Date de début
                        </span>

                        <span className="font-medium text-[#26392D]">
                          {policy.start_date || '—'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Date d'expiration
                        </span>

                        <span className="font-medium text-[#26392D]">
                          {policy.expiry_date || '—'}
                        </span>
                      </div>

                      {/* Renewal countdown */}
                      <div className="flex justify-between gap-4 border-t border-[#E5EBE5] pt-3">
                        <span className="text-[#718075]">
                          Renouvellement
                        </span>

                        <span
                          className={`text-right font-semibold ${
                            renewal.daysRemaining !== null &&
                            renewal.daysRemaining <= 10
                              ? 'text-amber-700'
                              : renewal.daysRemaining !== null &&
                                  renewal.daysRemaining < 0
                                ? 'text-red-700'
                                : 'text-[#174B2D]'
                          }`}
                        >
                          {renewal.countdown}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#718075]">
                          Prime
                        </span>

                        <span className="font-semibold text-[#174B2D]">
                          {policy.premium_dzd !== null
                            ? `${Number(policy.premium_dzd).toLocaleString('fr-FR')} DA`
                            : '—'}
                        </span>
                      </div>

                    </div>

                    {/* Renewal action */}
                    {(renewal.label === 'À renouveler' ||
                      renewal.label === 'Expire bientôt' ||
                      renewal.label === 'Expiré') && (
                      <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                        <p className="mb-3 text-xs leading-5 text-[#718075]">
                          Votre contrat nécessite une attention particulière.
                          Contactez votre agence pour connaître les démarches
                          de renouvellement.
                        </p>

                      <RenewalInfoModal
                        policyNumber={policy.policy_number}
                        expiryDate={policy.expiry_date}
                        agencyName={policy.agency_name}
                      />
                      </div>
                    )}

                  </article>
                )
              })}
            </div>
          </section>
        ) : (
          <section className="mt-8 border border-[#DCE4DC] bg-white p-7">
            <h2 className="text-xl font-bold text-[#174B2D]">
              Votre espace prospect
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#718075]">
              Votre compte prospect est actif. Vous pourrez retrouver ici
              les services et informations qui seront proposés aux futurs
              clients GAM.
            </p>
          </section>
        )}

        <p className="mt-10 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
