/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import ComplaintForm from './complaint-form'

export const instant = false

type Policy = {
  id: string
  policy_number: string
  contract_type: string | null
}

export default async function NewComplaintPage() {
  await io()

  const supabase = await createClient()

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

  const { data, error } = await supabase.rpc('get_my_linked_policies')

  if (error) {
    console.error('Policy retrieval error:', error.message)
  }

  const policies = (data || []) as Policy[]
  console.log('Policies received:', policies)

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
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
            href="/dashboard/complaints"
            className="border border-[#D5DED6] px-4 py-2 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
          >
            Retour aux réclamations
          </Link>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
          Assistance et relation client
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
          Déposer une réclamation
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#718075]">
          Décrivez votre demande avec précision afin de permettre à nos
          services de l'examiner.
        </p>

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <ComplaintForm policies={policies} />
        </section>

        <p className="mt-8 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
