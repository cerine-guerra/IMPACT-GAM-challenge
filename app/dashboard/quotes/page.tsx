import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'
import QuoteStudio, { type QuoteRecord } from './quote-studio'

export const instant = false

export default async function QuotesPage() {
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

  const { data: quotesData } = await supabase.rpc('get_my_quotes')
  const quotes = (quotesData || []) as QuoteRecord[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType={accountType} activePath="quotes" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <section className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            {t('quotes.tag')}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
            {t('quotes.title')}
          </h1>
          <p className="mt-2 text-sm text-[#718075]">
            {t('quotes.sub')}
          </p>
        </section>

        <QuoteStudio initialQuotes={quotes} />
      </div>
    </main>
  )
}
