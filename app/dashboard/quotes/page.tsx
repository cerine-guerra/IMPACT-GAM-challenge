import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import PortalHeader from '@/components/portal-header'
import PageIntro from '@/components/page-intro'
import QuoteStudio, {
  type QuoteRecord,
  type RenewalRequestRecord,
} from './quote-studio'

export const instant = false

export default async function QuotesPage() {
  await io()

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

  const [quotesRes, renewalsRes] = await Promise.all([
    supabase.rpc('get_my_quotes'),
    accountType === 'client'
      ? supabase.rpc('get_my_renewal_requests')
      : Promise.resolve({ data: [] }),
  ])

  const quotes = (quotesRes.data || []) as QuoteRecord[]
  const renewals = (renewalsRes.data || []) as RenewalRequestRecord[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType={accountType} activePath="quotes" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <PageIntro
          initialLocale={locale}
          tagKey="quotes.tag"
          titleKey="quotes.title"
          subKey="quotes.sub"
        />

        <QuoteStudio
          initialQuotes={quotes}
          initialRenewals={renewals}
          isClient={accountType === 'client'}
        />
      </div>
    </main>
  )
}
