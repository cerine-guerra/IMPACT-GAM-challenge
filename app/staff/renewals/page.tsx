import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import { translateContractType } from '@/lib/gam-data'
import LanguageSwitcher from '@/components/language-switcher'
import RenewalStatusControls from './renewal-status-controls'

export const instant = false

type StaffRenewal = {
  id: string
  request_number: string
  customer_name: string
  policy_number: string
  contract_type: string | null
  insurance_pack: string | null
  agency_name: string | null
  expiry_date: string | null
  request_type: string
  status: string
  customer_note: string | null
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
    meta: (agency: string, expiry: string, date: string) => string
    customerNote: string
    notProvided: string
  }
> = {
  fr: {
    staffTag: 'GAM Assurance · Personnel',
    title: (n) => `Demandes de renouvellement (${n})`,
    backStaff: 'Tableau de bord staff',
    empty: 'Aucune demande de renouvellement enregistrée pour le moment.',
    meta: (a, e, d) => `Agence : ${a} · Échéance : ${e} · Demandée le ${d}`,
    customerNote: 'Note client',
    notProvided: 'Non renseignée',
  },
  en: {
    staffTag: 'GAM Assurance · Staff',
    title: (n) => `Renewal requests (${n})`,
    backStaff: 'Staff dashboard',
    empty: 'No renewal requests recorded yet.',
    meta: (a, e, d) => `Agency: ${a} · Expiry: ${e} · Requested on ${d}`,
    customerNote: 'Customer note',
    notProvided: 'Not provided',
  },
  ar: {
    staffTag: 'GAM للتأمين · الموظفون',
    title: (n) => `طلبات تجديد العقود (${n})`,
    backStaff: 'لوحة تحكم الموظفين',
    empty: 'لا توجد طلبات تجديد مسجلة حتى الآن.',
    meta: (a, e, d) => `الوكالة: ${a} · الانتهاء: ${e} · بتاريخ ${d}`,
    customerNote: 'ملاحظة الزبون',
    notProvided: 'غير محددة',
  },
}

export default async function StaffRenewalsPage() {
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

  const { data } = await supabase.rpc('get_staff_renewal_requests')
  const renewals = (data || []) as StaffRenewal[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title(renewals.length)}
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
        {renewals.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            {ui.empty}
          </div>
        ) : (
          renewals.map((r) => (
            <article key={r.id} className="border border-[#DCE4DC] bg-white p-5">
              <p className="text-xs font-bold text-[#176B3A]">
                {r.request_number} · {r.policy_number} ·{' '}
                {r.contract_type
                  ? translateContractType(r.contract_type, locale)
                  : ui.notProvided}
              </p>
              <h2 className="mt-1 font-bold text-[#174B2D]">
                {r.customer_name} {r.insurance_pack ? `— ${r.insurance_pack}` : ''}
              </h2>
              <p className="mt-1 text-xs text-[#718075]">
                {ui.meta(
                  r.agency_name || ui.notProvided,
                  r.expiry_date || ui.notProvided,
                  new Date(r.created_at).toLocaleDateString(dateLocale)
                )}
              </p>
              {r.customer_note && (
                <p className="mt-2 text-xs text-[#26392D]">
                  <strong>{ui.customerNote}:</strong> {r.customer_note}
                </p>
              )}
              <RenewalStatusControls
                requestId={r.id}
                currentStatus={r.status}
                currentNote={r.staff_note}
              />
            </article>
          ))
        )}
      </div>
    </main>
  )
}
