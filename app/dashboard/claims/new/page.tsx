/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import PreDeclarationForm from './pre-declaration-form'

export const instant = false

type Policy = {
  policy_number: string
  agency_name: string | null
  start_date: string | null
  expiry_date: string | null
  contract_type: string | null
  vehicle_registration: string | null
}

export default async function NewPreDeclarationPage() {
  await io()

  const supabase = await createClient()

  // 1. Authenticate user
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
    .select('first_name, last_name, requested_account_type, client_verified_at')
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

  // 4. Retrieve verified linked policies
  const { data, error } = await supabase.rpc(
    'get_my_linked_policies'
  )

  const policies = (data || []) as Policy[]

  const fullName = [profile.first_name, profile.last_name]
    .filter(Boolean)
    .join(' ')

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

          <Link
            href="/dashboard/claims"
            className="border border-[#D5DED6] px-4 py-2 text-sm font-semibold text-[#287044] hover:bg-[#F4F6F2]"
          >
            Retour aux sinistres
          </Link>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
          Déclaration et accompagnement
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
          Pré-déclaration de sinistre
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#718075]">
          Renseignez les informations relatives à votre incident.
          Votre demande sera enregistrée pour son suivi.
        </p>

        {error ? (
          <div className="mt-8 border border-red-200 bg-white p-6">
            <p className="font-semibold text-red-700">
              Impossible de récupérer vos contrats.
            </p>
            <p className="mt-2 text-sm text-[#718075]">
              Veuillez réessayer ultérieurement.
            </p>
          </div>
        ) : policies.length === 0 ? (
          <div className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <p className="font-semibold text-[#174B2D]">
              Aucun contrat lié à votre compte.
            </p>
            <p className="mt-2 text-sm text-[#718075]">
              Vous devez disposer d'un contrat vérifié pour effectuer
              une pré-déclaration.
            </p>
          </div>
        ) : (
          <PreDeclarationForm
            fullName={fullName}
            policies={policies}
          />
        )}

        <p className="mt-10 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
