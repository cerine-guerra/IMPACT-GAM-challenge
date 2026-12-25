import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'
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
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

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
  const policies = (data || []) as Policy[]
  const fullName = [profile.first_name, profile.last_name]
    .filter(Boolean)
    .join(' ')

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="claims" />

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
          {t('claims.preDeclTag')}
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
          {t('claims.formTitle')}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#718075]">
          {t('claims.formSub')}
        </p>

        {error ? (
          <div className="mt-8 border border-red-200 bg-white p-6">
            <p className="font-semibold text-red-700">{t('claims.loadErr')}</p>
          </div>
        ) : policies.length === 0 ? (
          <div className="mt-8 border border-[#DCE4DC] bg-white p-6">
            <p className="font-semibold text-[#174B2D]">
              {t('claims.preDeclEmpty')}
            </p>
          </div>
        ) : (
          <PreDeclarationForm fullName={fullName} policies={policies} />
        )}

        <p className="mt-10 text-center text-xs text-[#89958C]">
          {t('common.footer')}
        </p>
      </div>
    </main>
  )
}
