'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CheckCircle2, MapPin, Phone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import { translateContractType } from '@/lib/gam-data'
import PreDeclarationDocChecklist from '@/components/pre-declaration-doc-checklist'

type Policy = {
  policy_number: string
  agency_name: string | null
  start_date: string | null
  expiry_date: string | null
  contract_type: string | null
  vehicle_registration: string | null
}

type Props = {
  fullName: string
  policies: Policy[]
}

export default function PreDeclarationForm({ fullName, policies }: Props) {
  const { t, locale } = useLanguage()
  const [policyNumber, setPolicyNumber] = useState(
    policies[0]?.policy_number || ''
  )
  const [incidentDate, setIncidentDate] = useState('')
  const [incidentLocation, setIncidentLocation] = useState('')
  const [comments, setComments] = useState('')
  const [draftRestored, setDraftRestored] = useState(false)

  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  const DRAFT_KEY = 'impact-gam-predecl-draft-v1'

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      try {
        const raw = window.localStorage.getItem(DRAFT_KEY)
        if (!raw) return
        const parsed = JSON.parse(raw) as {
          policyNumber?: string
          incidentDate?: string
          incidentLocation?: string
          comments?: string
        }
        if (
          parsed.policyNumber &&
          policies.some((p) => p.policy_number === parsed.policyNumber)
        ) {
          setPolicyNumber(parsed.policyNumber)
        }
        if (parsed.incidentDate) setIncidentDate(parsed.incidentDate)
        if (parsed.incidentLocation) setIncidentLocation(parsed.incidentLocation)
        if (parsed.comments) setComments(parsed.comments)
        if (parsed.incidentDate || parsed.incidentLocation || parsed.comments) {
          setDraftRestored(true)
        }
      } catch {
        // Ignore malformed draft
      }
    })
    return () => {
      cancelled = true
    }
  }, [policies])

  useEffect(() => {
    if (reference) return
    if (!incidentDate && !incidentLocation && !comments) return
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          policyNumber,
          incidentDate,
          incidentLocation,
          comments,
        })
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [policyNumber, incidentDate, incidentLocation, comments, reference])

  const [notificationStatus, setNotificationStatus] = useState<
    'sending' | 'sent' | 'failed' | null
  >(null)

  const selectedPolicy = policies.find(
    (policy) => policy.policy_number === policyNumber
  )

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const minimumDate = selectedPolicy?.start_date || '1900-01-01'
  const maximumDate = selectedPolicy?.expiry_date
    ? selectedPolicy.expiry_date < todayString
      ? selectedPolicy.expiry_date
      : todayString
    : todayString

  const isDateRangeValid = minimumDate <= maximumDate

  function detectGpsLocation() {
    if (!('geolocation' in navigator)) {
      setError(t('claims.errGpsUnsupported'))
      return
    }

    setLocating(true)
    setError('')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(5)
        const lng = position.coords.longitude.toFixed(5)
        setIncidentLocation((prev) =>
          prev.trim()
            ? `${prev.trim()} (GPS: ${lat}, ${lng})`
            : `GPS: ${lat}, ${lng}`
        )
        setLocating(false)
      },
      () => {
        setError(t('claims.errGpsDenied'))
        setLocating(false)
      },
      { timeout: 8000 }
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!incidentDate) {
      setError(t('claims.errDateRequired'))
      return
    }

    if (
      !isDateRangeValid ||
      incidentDate < minimumDate ||
      incidentDate > maximumDate
    ) {
      setError(t('claims.errDateRange'))
      return
    }

    setLoading(true)
    const supabase = createClient()

    const { data, error: submissionError } = await supabase.rpc(
      'submit_pre_declaration',
      {
        p_policy_number: policyNumber,
        p_incident_date: incidentDate,
        p_incident_location: incidentLocation,
        p_comments: comments || null,
      }
    )

    if (submissionError || !data) {
      setLoading(false)
      setError(submissionError?.message || t('claims.loadErr'))
      return
    }

    const declarationId = data as string
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Ignore
    }
    setDraftRestored(false)
    setReference(declarationId)
    setNotificationStatus('sending')

    try {
      const response = await fetch('/api/pre-declarations/notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ declarationId }),
      })
      const result = await response.json()
      setNotificationStatus(
        response.ok && result.success === true ? 'sent' : 'failed'
      )
    } catch {
      setNotificationStatus('failed')
    }

    setLoading(false)
  }

  if (reference) {
    return (
      <section className="mt-8 space-y-6 border border-[#DCE4DC] bg-white p-6 sm:p-7">
        <div className="flex h-12 w-12 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#174B2D]">
            {t('claims.savedTitle')}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#718075]">
            {t('claims.savedBody')} <strong>{policyNumber}</strong>.
          </p>
        </div>

        <div className="border border-[#DCE4DC] bg-[#F4F6F2] p-4">
          <p className="text-xs font-semibold uppercase text-[#718075]">
            {t('claims.ref')}
          </p>
          <p className="mt-2 break-all font-bold text-[#174B2D]">{reference}</p>
        </div>

        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-sm font-semibold text-[#174B2D]">
            {t('claims.agencyNotif')}
          </p>
          {notificationStatus === 'sending' && (
            <p className="mt-2 text-sm text-[#718075]">{t('common.sending')}</p>
          )}
          {notificationStatus === 'sent' && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#176B3A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t('claims.agencyNotifSent')} —{' '}
                {selectedPolicy?.agency_name || ''}
              </span>
            </p>
          )}
          {notificationStatus === 'failed' && (
            <p className="mt-2 text-sm text-amber-800">
              {t('claims.agencyNotifPending')}
            </p>
          )}
        </div>

        <div className="border border-[#DCE4DC] p-5">
          <PreDeclarationDocChecklist
            declarationId={reference}
            policyNumber={policyNumber}
            contractType={selectedPolicy?.contract_type || null}
            initialDocuments={[]}
          />
        </div>

        <div className="border-s-4 border-red-600 bg-red-50 p-4">
          <p className="font-bold text-red-800">
            {t('claims.mandatoryWarningTitle')}
          </p>
          <p className="mt-2 text-sm leading-6 text-red-800">
            {t('claims.sixDaysReminder')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href="/dashboard/agencies"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{t('claims.nearestAgencyBtn')}</span>
          </Link>
          <Link
            href="/dashboard/agencies#assistance"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#176B3A] bg-white px-5 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>{t('claims.roadsideBtn')}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBE5] pt-4 text-xs text-[#718075]">
          <span>{t('claims.notOfficialNotice')}</span>
          <Link
            href="/dashboard/claims"
            className="font-semibold text-[#176B3A] underline"
          >
            {t('nav.backClaims')} →
          </Link>
        </div>
      </section>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 space-y-6 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8"
    >
      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-2.5 text-xs text-[#176B3A]">
          <span>
            {locale === 'ar'
              ? 'تمت استعادة مسودة التصريح المحفوظة محلياً على جهازك.'
              : locale === 'en'
                ? 'Your locally saved offline draft has been restored.'
                : 'Votre brouillon enregistré localement a été restauré.'}
          </span>
          <button
            type="button"
            onClick={() => {
              window.localStorage.removeItem(DRAFT_KEY)
              setIncidentDate('')
              setIncidentLocation('')
              setComments('')
              setDraftRestored(false)
            }}
            className="font-semibold underline"
          >
            {locale === 'ar'
              ? 'مسح المسودة'
              : locale === 'en'
                ? 'Clear draft'
                : 'Effacer'}
          </button>
        </div>
      )}
      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          {t('claims.insuredInfo')}
        </h2>
        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            {t('claims.fullName')}
          </label>
          <input
            value={fullName}
            readOnly
            className="min-h-[44px] w-full border border-[#DCE4DC] bg-[#F4F6F2] px-4 py-3 text-sm text-[#718075]"
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          {t('claims.policyConcerned')}
        </h2>
        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            {t('dash.policyNumber')}
          </label>
          <select
            value={policyNumber}
            onChange={(e) => setPolicyNumber(e.target.value)}
            required
            className="min-h-[44px] w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
          >
            {policies.map((policy) => (
              <option key={policy.policy_number} value={policy.policy_number}>
                {policy.policy_number} —{' '}
                {translateContractType(policy.contract_type, locale)}
              </option>
            ))}
          </select>
        </div>

        {selectedPolicy && (
          <div className="mt-3 space-y-1 text-sm text-[#718075]">
            <p>
              {t('dash.contractType')} :{' '}
              {translateContractType(selectedPolicy.contract_type, locale)}
            </p>
            <p>
              {t('dash.agency')} :{' '}
              {selectedPolicy.agency_name || t('common.notProvidedF')}
            </p>
            <p>
              {t('claims.plate')} :{' '}
              {selectedPolicy.vehicle_registration || t('common.notProvidedF')}
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          {t('claims.incidentInfo')}
        </h2>
        <div className="mt-4 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              {t('claims.incidentDate')}
            </label>
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              min={minimumDate}
              max={maximumDate}
              required
              disabled={!isDateRangeValid}
              className="min-h-[44px] w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A] disabled:bg-[#F4F6F2]"
            />
            {!isDateRangeValid && (
              <p className="mt-2 text-sm text-red-600">
                {t('claims.errDateRange')}
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-sm font-semibold text-[#435449]">
                {t('claims.location')}
              </label>
              <button
                type="button"
                onClick={detectGpsLocation}
                disabled={locating}
                className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#D5DED6] bg-[#F8FAF7] px-3 py-1.5 text-xs font-semibold text-[#176B3A] transition hover:bg-[#EDF5EC]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locating ? t('claims.locating') : t('claims.useGps')}</span>
              </button>
            </div>
            <input
              type="text"
              value={incidentLocation}
              onChange={(e) => setIncidentLocation(e.target.value)}
              maxLength={500}
              required
              placeholder={t('claims.locationPlaceholder')}
              className="min-h-[44px] w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              {t('claims.commentsLabel')}
            </label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              maxLength={5000}
              rows={5}
              placeholder={t('claims.commentsPlaceholder')}
              className="w-full resize-y border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>
      </section>

      <div className="border-s-4 border-amber-500 bg-amber-50 p-4">
        <p className="font-bold text-amber-900">
          {t('claims.mandatoryWarningTitle')}
        </p>
        <p className="mt-2 text-sm leading-6 text-amber-800">
          {t('claims.mandatoryWarningBody')}
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="border-t border-[#E5EBE5] pt-5">
        <button
          type="submit"
          disabled={loading || !policyNumber}
          className="min-h-[46px] w-full bg-[#176B3A] px-5 py-3 font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-60"
        >
          {loading ? t('common.sending') : t('claims.submitPreDecl')}
        </button>
      </div>
    </form>
  )
}
