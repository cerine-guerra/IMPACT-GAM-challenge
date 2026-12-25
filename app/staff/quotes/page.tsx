import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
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

export default async function StaffQuotesPage() {
  await io()

  const supabase = await createClient()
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
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              GAM Assurance · Personnel
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              Gestion des devis ({quotes.length})
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="text-sm font-semibold text-[#176B3A] hover:underline"
            >
              ← Tableau de bord staff
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-6 py-8">
        {quotes.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            Aucune demande de devis pour le moment.
          </div>
        ) : (
          quotes.map((q) => (
            <article key={q.id} className="border border-[#DCE4DC] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#176B3A]">
                    {q.quote_number} · {q.contract_type}
                  </p>
                  <h2 className="mt-1 font-bold text-[#174B2D]">
                    {q.customer_name || 'Utilisateur'} ({q.account_type}) —{' '}
                    {q.selected_pack}
                  </h2>
                  <p className="mt-1 text-xs text-[#718075]">
                    Budget : {Number(q.budget_dzd).toLocaleString('fr-FR')} DA ·
                    Estimé :{' '}
                    {Number(q.estimated_premium_dzd).toLocaleString('fr-FR')} DA ·
                    Le {new Date(q.created_at).toLocaleDateString('fr-FR')}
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
