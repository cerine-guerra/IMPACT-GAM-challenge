import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, tKey } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'

export const instant = false

type Claim = {
  claim_id: string
  claim_number: string
  policy_number: string
  incident_date: string | null
  vehicle_registration: string | null
  agency_name: string | null
  status: string
  next_step: string | null
  created_at: string
  status_history: {
    status: string
    next_step: string | null
    public_note: string | null
    recorded_at: string
  }[]
}

export default async function ClaimDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()

  const { id } = await params
  const supabase = await createClient()
  const locale = await getServerLocale()
  const dateLocale = getDateLocale(locale)
  const t = (key: string) => tKey(locale, key)

  const formatDate = (date: string | null) =>
    date
      ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(dateLocale)
      : t('common.notProvidedF')

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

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

  const { data, error } = await supabase.rpc('get_my_claims')

  if (error) {
    console.error('Claim retrieval error:', error.message)
    return (
      <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
        <PortalHeader accountType="client" activePath="claims" />
        <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
          <Link
            href="/dashboard/claims"
            className="inline-flex items-center border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#287044]"
          >
            ← {t('nav.backClaims')}
          </Link>
          <section className="mt-8 border border-red-200 bg-white p-7">
            <h1 className="font-bold text-red-700">{t('claims.loadErr')}</h1>
          </section>
        </div>
      </main>
    )
  }

  const claims = (data || []) as Claim[]
  const claim = claims.find((item) => item.claim_id === id)
  if (!claim) notFound()

  const history = claim.status_history || []

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="claims" />

      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <Link
          href="/dashboard/claims"
          className="inline-flex min-h-[42px] items-center border border-[#D5DED6] bg-white px-4 py-2 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
        >
          ← {t('nav.backClaims')}
        </Link>

        <section className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            {t('claims.tag')}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
            {t('claims.detailTitle')}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#718075]">
            {t('claims.detailSub')}
          </p>
        </section>

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                {t('claims.caseNumber')}
              </p>
              <h2 className="mt-2 break-all text-xl font-bold text-[#174B2D]">
                {claim.claim_number}
              </h2>
            </div>

            <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#28613B]">
              {claim.status}
            </span>
          </div>

          <div className="mt-7 border-t border-[#E5EBE5] pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {t('claims.infoTitle')}
            </h3>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#89958C]">{t('dash.policyNumber')}</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.policy_number}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#89958C]">{t('claims.incidentDate')}</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {formatDate(claim.incident_date)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#89958C]">{t('claims.plate')}</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.vehicle_registration || t('common.notProvidedF')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#89958C]">{t('dash.agency')}</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {claim.agency_name || t('common.notProvidedF')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#89958C]">{t('claims.recordedOn')}</p>
                <p className="mt-1 text-sm font-semibold text-[#26392D]">
                  {formatDate(claim.created_at)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 border-t border-[#E5EBE5] pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {t('claims.nextStep')}
            </h3>
            <div className="mt-3 border border-[#E5EBE5] bg-[#F8FAF7] p-4">
              <p className="text-sm leading-6 text-[#26392D]">
                {claim.next_step || t('claims.noNextStep')}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <div className="border-b border-[#E5EBE5] pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {t('claims.timelineTag')}
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              {t('claims.timelineTitle')}
            </h2>
          </div>

          {history.length === 0 ? (
            <p className="py-8 text-sm text-[#718075]">
              {t('claims.timelineEmpty')}
            </p>
          ) : (
            <div className="pt-7">
              {history.map((entry, index) => (
                <div
                  key={`${claim.claim_id}-${index}`}
                  className="relative border-s-2 border-[#DCE8D9] pb-8 ps-7 last:border-transparent last:pb-0"
                >
                  <span className="absolute -start-[7px] top-0 h-3 w-3 rounded-full border-2 border-white bg-[#6E9E3E] ring-1 ring-[#6E9E3E]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#174B2D]">
                      {entry.status}
                    </h3>
                    <span className="text-xs text-[#89958C]">
                      {new Date(entry.recorded_at).toLocaleDateString(
                        dateLocale
                      )}
                    </span>
                  </div>
                  {entry.public_note && (
                    <p className="mt-3 text-sm leading-6 text-[#718075]">
                      {entry.public_note}
                    </p>
                  )}
                  {entry.next_step && (
                    <div className="mt-3 border border-[#E5EBE5] bg-[#F4F6F2] p-4">
                      <p className="text-xs font-semibold text-[#6D963F]">
                        {t('claims.nextStep')}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#26392D]">
                        {entry.next_step}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-xs text-[#89958C]">
          {t('common.footer')}
        </p>
      </div>
    </main>
  )
}
