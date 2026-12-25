import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import PortalHeader from '@/components/portal-header'
import PageIntro from '@/components/page-intro'
import AgenciesClient from './agencies-client'

export const instant = false

export default async function AgenciesPage({
  searchParams,
}: {
  searchParams: Promise<{ agency?: string }>
}) {
  await io()

  const { agency } = await searchParams
  const supabase = await createClient()
  const locale = await getServerLocale()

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

  if (!profile) {
    redirect('/register?status=incomplete')
  }

  const accountType =
    profile.requested_account_type === 'client' && profile.client_verified_at
      ? 'client'
      : 'prospect'

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType={accountType} activePath="agencies" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <PageIntro
          initialLocale={locale}
          tagKey="agencies.tag"
          titleKey="agencies.title"
          subKey="agencies.sub"
        />

        <AgenciesClient initialAgencyFilter={agency} />
      </div>
    </main>
  )
}
