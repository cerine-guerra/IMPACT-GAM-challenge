import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey, type Locale } from '@/lib/translations'
import { translateContractType } from '@/lib/gam-data'
import PortalHeader from '@/components/portal-header'
import RenewalInfoModal from './renewal-info-modal'
import AddPolicyModal from '@/components/add-policy-modal'
import AssistantGamWidget from '@/components/assistant-gam-widget'

export const instant = false

function getPolicyRenewalInfo(
  expiryDate: string | null,
  contractStatus: string | null,
  locale: Locale
) {
  const t = (key: string) => tKey(locale, key)
  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const getPart = (type: string) =>
    todayParts.find((part) => part.type === type)?.value ?? ''

  const today = Date.UTC(
    Number(getPart('year')),
    Number(getPart('month')) - 1,
    Number(getPart('day'))
  )

  let daysRemaining: number | null = null

  if (expiryDate) {
    const [year, month, day] = expiryDate.split('-').map(Number)
    const expiry = Date.UTC(year, month - 1, day)
    daysRemaining = Math.round((expiry - today) / (1000 * 60 * 60 * 24))
  }

  const sourceStatus = contractStatus?.trim() || ''

  let statusCode: 'cancelled' | 'suspended' | 'expired' | 'toRenew' | 'expiringSoon' | 'active' | 'unknown' = 'unknown'
  let label = sourceStatus || t('policy.status.unknown')
  let color = 'border-gray-200 bg-gray-50 text-gray-600'

  if (sourceStatus === 'Résilié') {
    statusCode = 'cancelled'
    label = t('policy.status.cancelled')
    color = 'border-red-200 bg-red-50 text-red-700'
  } else if (sourceStatus === 'Suspendu') {
    statusCode = 'suspended'
    label = t('policy.status.suspended')
    color = 'border-orange-200 bg-orange-50 text-orange-700'
  } else if (daysRemaining !== null && daysRemaining < 0) {
    statusCode = 'expired'
    label = t('policy.status.expired')
    color = 'border-red-200 bg-red-50 text-red-700'
  } else if (sourceStatus === 'À renouveler') {
    statusCode = 'toRenew'
    label = t('policy.status.toRenew')
    color = 'border-amber-200 bg-amber-50 text-amber-700'
  } else if (daysRemaining !== null && daysRemaining <= 10) {
    statusCode = 'expiringSoon'
    label = t('policy.status.expiringSoon')
    color = 'border-amber-200 bg-amber-50 text-amber-700'
  } else if (sourceStatus === 'Actif') {
    statusCode = 'active'
    label = t('policy.status.active')
    color = 'border-green-200 bg-green-50 text-green-700'
  }

  let countdown = t('policy.countdown.unknown')

  if (daysRemaining !== null) {
    if (daysRemaining < 0) {
      countdown = t('policy.countdown.expiredDays').replace(
        '{n}',
        String(Math.abs(daysRemaining))
      )
    } else if (daysRemaining === 0) {
      countdown = t('policy.countdown.today')
    } else if (daysRemaining === 1) {
      countdown = t('policy.countdown.tomorrow')
    } else {
      countdown = t('policy.countdown.inDays').replace(
        '{n}',
        String(daysRemaining)
      )
    }
  }

  return {
    statusCode,
    label,
    color,
    countdown,
    daysRemaining,
  }
}

type LinkedPolicy = {
  id: string
  policy_number: string
  client_name: string | null
  agency_name: string | null
  start_date: string | null
  expiry_date: string | null
  contract_type: string | null
  insurance_pack: string | null
  contract_status: string | null
  payment_mode: string | null
  premium_dzd: number | null
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_registration: string | null
}

export default async function DashboardPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)

  // 1. Verify the authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Retrieve the user's profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(
      'first_name, last_name, requested_account_type, client_verified_at'
    )
    .eq('id', user.id)
    .maybeSingle()

  if (profileError || !profile) {
    redirect('/register?status=incomplete')
  }

  // 3. Check the legal reference acknowledgement
  const { data: acknowledgements, error: acknowledgementError } =
    await supabase
      .from('terms_acceptances')
      .select('id')
      .eq('user_id', user.id)
      .eq('document_type', 'legal_reference_acknowledgement')
      .eq('consent_given', true)
      .limit(1)

  if (
    acknowledgementError ||
    !acknowledgements ||
    acknowledgements.length === 0
  ) {
    redirect('/register?status=incomplete')
  }

  // 4. Retrieve linked policies, open claims, and renewal requests for clients only
  let policies: LinkedPolicy[] = []
  let activeClaimsCount = 0
  let openComplaintsCount = 0
  let renewalRequests: {
    policy_id: string
    request_number: string
    status: string
    staff_note: string | null
  }[] = []

  if (profile.requested_account_type === 'client') {
    if (!profile.client_verified_at) {
      redirect('/register?status=incomplete')
    }

    const [policiesRes, claimsRes, complaintsRes, renewalsRes] =
      await Promise.all([
        supabase.rpc('get_my_linked_policies'),
        supabase.rpc('get_my_claims'),
        supabase.rpc('get_my_complaints'),
        supabase.rpc('get_my_renewal_requests'),
      ])

    if (policiesRes.error || !policiesRes.data || policiesRes.data.length === 0) {
      redirect('/register?status=incomplete')
    }

    policies = policiesRes.data as LinkedPolicy[]
    activeClaimsCount = Array.isArray(claimsRes.data) ? claimsRes.data.length : 0
    openComplaintsCount = Array.isArray(complaintsRes.data)
      ? complaintsRes.data.filter(
          (c: { status: string }) => c.status !== 'closed'
        ).length
      : 0
    renewalRequests = Array.isArray(renewalsRes.data)
      ? (renewalsRes.data as {
          policy_id: string
          request_number: string
          status: string
          staff_note: string | null
        }[])
      : []
  } else if (profile.requested_account_type !== 'prospect') {
    redirect('/register?status=incomplete')
  }

  const accountType = profile.requested_account_type as 'client' | 'prospect'
  const fullName =
    [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
    'Utilisateur'

  const hasAutoPolicy = policies.some(
    (p) => (p.contract_type || '').toLowerCase() === 'automobile'
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType={accountType} activePath="dashboard" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Welcome section */}
        <section className="border border-[#DCE4DC] bg-white p-7 shadow-[0_8px_30px_rgba(23,75,45,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                {t('dash.tag')}
              </p>

              <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
                {t('dash.hello')} {fullName}.
              </h1>

              <p className="mt-2 text-sm leading-6 text-[#718075]">
                {accountType === 'client'
                  ? t('dash.clientSub')
                  : t('dash.prospectSub')}
              </p>

              <div className="mt-4 inline-flex border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#28613B]">
                {accountType === 'client'
                  ? t('dash.verifiedClient')
                  : t('dash.prospectAccount')}
              </div>
            </div>

            {accountType === 'client' && (
              <div className="grid w-full grid-cols-3 gap-2.5 sm:w-auto sm:min-w-[340px] sm:gap-3">
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3 text-center sm:p-4">
                  <p className="text-xl font-bold text-[#176B3A] sm:text-2xl">
                    {policies.length}
                  </p>
                  <p className="mt-1 text-[11px] text-[#718075] sm:text-xs">
                    {t('dash.statPolicies')}
                  </p>
                </div>
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3 text-center sm:p-4">
                  <p className="text-xl font-bold text-[#176B3A] sm:text-2xl">
                    {activeClaimsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-[#718075] sm:text-xs">
                    {t('dash.statClaims')}
                  </p>
                </div>
                <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-3 text-center sm:p-4">
                  <p className="text-xl font-bold text-[#176B3A] sm:text-2xl">
                    {openComplaintsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-[#718075] sm:text-xs">
                    {t('dash.statTickets')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {accountType === 'client' ? (
          <>
            {/* Quick service shortcuts */}
            <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/dashboard/claims"
                className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('dash.cardClaimsTag')}
                </p>
                <h2 className="mt-2 text-base font-bold text-[#174B2D]">
                  {t('dash.cardClaimsTitle')}
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-[#718075]">
                  {t('dash.cardClaimsDesc')}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                  {t('common.access')} →
                </span>
              </Link>

              <Link
                href="/dashboard/complaints"
                className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('dash.cardCompTag')}
                </p>
                <h2 className="mt-2 text-base font-bold text-[#174B2D]">
                  {t('dash.cardCompTitle')}
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-[#718075]">
                  {t('dash.cardCompDesc')}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                  {t('common.access')} →
                </span>
              </Link>

              <Link
                href="/dashboard/quotes"
                className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('dash.cardQuotesTag')}
                </p>
                <h2 className="mt-2 text-base font-bold text-[#174B2D]">
                  {t('dash.cardQuotesTitle')}
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-[#718075]">
                  {t('dash.cardQuotesDesc')}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                  {t('common.access')} →
                </span>
              </Link>

              <Link
                href={hasAutoPolicy ? '/dashboard/vehicle' : '/dashboard/agencies'}
                className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {hasAutoPolicy ? t('dash.cardVehicleTag') : t('dash.cardAgenciesTag')}
                </p>
                <h2 className="mt-2 text-base font-bold text-[#174B2D]">
                  {hasAutoPolicy ? t('dash.cardVehicleTitle') : t('dash.cardAgenciesTitle')}
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-[#718075]">
                  {hasAutoPolicy ? t('dash.cardVehicleDesc') : t('dash.cardAgenciesDesc')}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                  {t('common.access')} →
                </span>
              </Link>
            </section>

            {/* Insurance policies */}
            <section className="mt-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#174B2D]">
                    {t('dash.myPolicies')} ({policies.length})
                  </h2>
                  <p className="mt-1 text-sm text-[#718075]">
                    {t('dash.myPoliciesSub')}
                  </p>
                </div>

                <AddPolicyModal />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {policies.map((policy) => {
                  const renewal = getPolicyRenewalInfo(
                    policy.expiry_date,
                    policy.contract_status,
                    locale
                  )

                  const hasVehicle =
                    policy.vehicle_make ||
                    policy.vehicle_model ||
                    policy.vehicle_registration
                  const isAuto =
                    (policy.contract_type || '').toLowerCase() === 'automobile'

                  return (
                    <article
                      key={policy.policy_number}
                      className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                            {t('dash.policyNumber')}
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-[#174B2D]">
                            {policy.policy_number}
                          </h3>
                        </div>

                        <span
                          className={`border px-2.5 py-1 text-xs font-semibold ${renewal.color}`}
                        >
                          {renewal.label}
                        </span>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-[#E5EBE5] pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.policyHolder')}</span>
                          <span className="text-end font-semibold text-[#174B2D]">
                            {policy.client_name || fullName}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.contractType')}</span>
                          <span className="text-end font-medium text-[#26392D]">
                            {translateContractType(policy.contract_type, locale)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.pack')}</span>
                          <span className="text-end font-medium text-[#26392D]">
                            {policy.insurance_pack || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.agency')}</span>
                          <span className="text-end font-medium text-[#26392D]">
                            {policy.agency_name || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.startDate')}</span>
                          <span className="font-medium text-[#26392D]">
                            {policy.start_date || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.expiryDate')}</span>
                          <span className="font-medium text-[#26392D]">
                            {policy.expiry_date || '—'}
                          </span>
                        </div>

                        {hasVehicle && isAuto && (
                          <div className="flex justify-between gap-4">
                            <span className="text-[#718075]">{t('dash.vehicle')}</span>
                            <span className="text-end font-medium text-[#26392D]">
                              {[policy.vehicle_make, policy.vehicle_model]
                                .filter(Boolean)
                                .join(' ') || 'Véhicule'}
                              {policy.vehicle_registration
                                ? ` · ${policy.vehicle_registration}`
                                : ''}
                            </span>
                          </div>
                        )}

                        {/* Renewal countdown (fixed: negative check before <= 10!) */}
                        <div className="flex justify-between gap-4 border-t border-[#E5EBE5] pt-3">
                          <span className="text-[#718075]">{t('dash.renewal')}</span>
                          <span
                            className={`text-end font-semibold ${
                              renewal.daysRemaining !== null &&
                              renewal.daysRemaining < 0
                                ? 'text-red-700'
                                : renewal.daysRemaining !== null &&
                                    renewal.daysRemaining <= 10
                                  ? 'text-amber-700'
                                  : 'text-[#174B2D]'
                            }`}
                          >
                            {renewal.countdown}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{t('dash.premium')}</span>
                          <span className="font-semibold text-[#174B2D]">
                            {policy.premium_dzd !== null
                              ? `${Number(policy.premium_dzd).toLocaleString('fr-FR')} DA`
                              : '—'}
                          </span>
                        </div>
                      </div>

                      {/* Renewal action & live renewal request badge */}
                      {(renewal.statusCode === 'toRenew' ||
                        renewal.statusCode === 'expiringSoon' ||
                        renewal.statusCode === 'expired') && (() => {
                        const activeRenewal = renewalRequests.find(
                          (r) =>
                            r.policy_id === policy.id &&
                            r.status !== 'cancelled'
                        )
                        const renewalStatusLabel = activeRenewal
                          ? ({
                              fr: {
                                requested: 'Demandé',
                                in_progress: 'En cours',
                                approved: 'Approuvé',
                                completed: 'Renouvelé',
                              },
                              en: {
                                requested: 'Requested',
                                in_progress: 'In progress',
                                approved: 'Approved',
                                completed: 'Renewed',
                              },
                              ar: {
                                requested: 'مطلوب',
                                in_progress: 'قيد المعالجة',
                                approved: 'مقبول',
                                completed: 'مجدّد',
                              },
                            }[locale][
                              activeRenewal.status as
                                | 'requested'
                                | 'in_progress'
                                | 'approved'
                                | 'completed'
                            ] || activeRenewal.status)
                          : null

                        return (
                          <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                            {activeRenewal ? (
                              <div className="mb-3 border border-[#D5E6D5] bg-[#EFF7ED] p-3 text-xs text-[#174B2D]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-[#176B3A]">
                                    {activeRenewal.request_number} ·{' '}
                                    {renewalStatusLabel}
                                  </span>
                                  <Link
                                    href="/dashboard/quotes#renewals"
                                    className="font-semibold text-[#176B3A] underline hover:text-[#174B2D]"
                                  >
                                    {locale === 'ar'
                                      ? 'متابعة الطلب'
                                      : locale === 'en'
                                        ? 'Track request'
                                        : 'Suivre ma demande'}
                                  </Link>
                                </div>
                                {activeRenewal.staff_note && (
                                  <p className="mt-1.5 text-[11px] text-[#26392D]">
                                    {activeRenewal.staff_note}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mb-3 text-xs leading-5 text-[#718075]">
                                {t('dash.renewalAlert')}
                              </p>
                            )}

                            <RenewalInfoModal
                              policyId={policy.id}
                              policyNumber={policy.policy_number}
                              expiryDate={policy.expiry_date}
                              agencyName={policy.agency_name}
                              activeRenewalStatus={activeRenewal?.status || null}
                              activeRenewalNumber={
                                activeRenewal?.request_number || null
                              }
                            />
                          </div>
                        )
                      })()}
                    </article>
                  )
                })}
              </div>
            </section>
          </>
        ) : (
          /* Prospect restricted dashboard (GAM V1 p.3: Devis + Onglet Utile uniquement) */
          <section className="mt-8 space-y-6">
            <div className="border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-5 py-4 text-sm text-[#65551D]">
              {t('dash.prospectNotice')}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="border border-[#DCE4DC] bg-white p-7 shadow-[0_5px_20px_rgba(23,75,45,0.04)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('dash.cardQuotesTag')}
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
                  {t('dash.prospectQuoteTitle')}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#718075]">
                  {t('quotes.sub')}
                </p>
                <Link
                  href="/dashboard/quotes"
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
                >
                  {t('dash.prospectQuoteBtn')} →
                </Link>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-7 shadow-[0_5px_20px_rgba(23,75,45,0.04)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('dash.cardAgenciesTag')}
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
                  {t('dash.prospectUsefulTitle')}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#718075]">
                  {t('agencies.sub')}
                </p>
                <Link
                  href="/dashboard/agencies"
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center border border-[#176B3A] bg-white px-5 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
                >
                  {t('dash.prospectUsefulBtn')} →
                </Link>
              </div>
            </div>

            <div className="border border-[#DCE4DC] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-[#174B2D]">
                    {t('dash.prospectUpgradeTitle')}
                  </h3>
                  <p className="mt-1 text-xs text-[#718075]">
                    {t('dash.prospectUpgradeSub')}
                  </p>
                </div>
                <AddPolicyModal />
              </div>
            </div>
          </section>
        )}

        <p className="mt-10 text-center text-xs text-[#89958C]">
          {t('common.footer')}
        </p>
      </div>

      <AssistantGamWidget />
    </main>
  )
}
