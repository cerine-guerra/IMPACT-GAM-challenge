import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import { translateContractType } from '@/lib/gam-data'
import LanguageSwitcher from '@/components/language-switcher'
import QuoteStatusControls from './quote-status-controls'

export const instant = false

type StaffQuote = {
  id: string
  quote_number: string
  customer_name: string
  account_type: string
  contract_type: string
  budget_dzd: number
  selected_pack: string
  estimated_premium_dzd: number
  status: string
  staff_note: string | null
  created_at: string
}

const UI: Record<
  Locale,
  {
    staffTag: string
    title: (n: number) => string
    backStaff: string
    empty: string
    userFallback: string
    clientRole: string
    prospectRole: string
    summaryLine: (budget: string, est: string, date: string) => string
  }
> = {
  fr: {
    staffTag: 'GAM Assurance · Personnel',
    title: (n) => `Gestion des devis (${n})`,
    backStaff: 'Tableau de bord staff',
    empty: 'Aucune demande de devis pour le moment.',
    userFallback: 'Utilisateur',
    clientRole: 'client',
    prospectRole: 'prospect',
    summaryLine: (b, e, d) =>
      `Budget : ${b} DA · Estimé : ${e} DA · Le ${d}`,
  },
  en: {
    staffTag: 'GAM Assurance · Staff',
    title: (n) => `Quotes management (${n})`,
    backStaff: 'Staff dashboard',
    empty: 'No quote requests yet.',
    userFallback: 'User',
    clientRole: 'client',
    prospectRole: 'prospect',
    summaryLine: (b, e, d) =>
      `Budget: ${b} DZD · Estimate: ${e} DZD · On ${d}`,
  },
  ar: {
    staffTag: 'GAM للتأمين · الموظفون',
    title: (n) => `تسيير عروض الأسعار (${n})`,
    backStaff: 'لوحة تحكم الموظفين',
    empty: 'لا توجد طلبات عروض أسعار حتى الآن.',
    userFallback: 'مستخدم',
    clientRole: 'زبون',
    prospectRole: 'مهتم',
    summaryLine: (b, e, d) =>
      `الميزانية: ${b} دج · التقدير: ${e} دج · بتاريخ ${d}`,
  },
}

export default async function StaffQuotesPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')
  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) redirect('/dashboard')

  const { data } = await supabase.rpc('get_staff_quotes')
  const quotes = (data || []) as StaffQuote[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title(quotes.length)}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
            >
              <ArrowLeft
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
              <span>{ui.backStaff}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6">
        {quotes.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            {ui.empty}
          </div>
        ) : (
          quotes.map((q) => (
            <article key={q.id} className="border border-[#DCE4DC] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#176B3A]">
                    {q.quote_number} ·{' '}
                    {translateContractType(q.contract_type, locale)}
                  </p>
                  <h2 className="mt-1 font-bold text-[#174B2D]">
                    {q.customer_name || ui.userFallback} (
                    {q.account_type === 'client'
                      ? ui.clientRole
                      : ui.prospectRole}
                    ) — {q.selected_pack}
                  </h2>
                  <p className="mt-1 text-xs text-[#718075]">
                    {ui.summaryLine(
                      Number(q.budget_dzd).toLocaleString(dateLocale),
                      Number(q.estimated_premium_dzd).toLocaleString(dateLocale),
                      new Date(q.created_at).toLocaleDateString(dateLocale)
                    )}
                  </p>
                </div>
              </div>
              <QuoteStatusControls
                quoteId={q.id}
                currentStatus={q.status}
                currentNote={q.staff_note}
              />
            </article>
          ))
        )}
      </div>
    </main>
  )
}
