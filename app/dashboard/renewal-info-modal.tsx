'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, CheckCircle2, RefreshCw, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

type RenewalInfoModalProps = {
  policyId: string
  policyNumber: string
  expiryDate: string | null
  agencyName: string | null
  activeRenewalStatus?: string | null
  activeRenewalNumber?: string | null
}

const COPY: Record<
  Locale,
  {
    requestHeading: string
    noteLabel: string
    notePlaceholder: string
    requestBtn: string
    requesting: string
    alreadyRequested: (num: string, status: string) => string
    successMsg: string
    errorMsg: string
    statusLabels: Record<string, string>
  }
> = {
  fr: {
    requestHeading: 'Renouveler à l’identique en ligne',
    noteLabel: 'Message pour votre agence GAM (facultatif)',
    notePlaceholder: 'Ex. Souhait de renouvellement annuel, appel souhaité le matin...',
    requestBtn: 'Demander le renouvellement identique',
    requesting: 'Envoi de la demande...',
    alreadyRequested: (num, st) =>
      `Demande ${num} enregistrée — Statut : ${st}`,
    successMsg:
      'Votre demande de renouvellement a été transmise à votre agence GAM.',
    errorMsg: 'Impossible d’enregistrer la demande de renouvellement.',
    statusLabels: {
      requested: 'Demandé',
      in_progress: 'En cours',
      approved: 'Approuvé',
      completed: 'Finalisé',
      cancelled: 'Annulé',
    },
  },
  en: {
    requestHeading: 'Renew with same terms online',
    noteLabel: 'Note for your GAM agency (optional)',
    notePlaceholder: 'E.g. Annual renewal preferred, morning callback...',
    requestBtn: 'Request same-terms renewal',
    requesting: 'Submitting request...',
    alreadyRequested: (num, st) => `Request ${num} recorded — Status: ${st}`,
    successMsg: 'Your renewal request has been forwarded to your GAM agency.',
    errorMsg: 'Unable to submit your renewal request right now.',
    statusLabels: {
      requested: 'Requested',
      in_progress: 'In progress',
      approved: 'Approved',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
  },
  ar: {
    requestHeading: 'تجديد العقد بنفس الشروط عبر الإنترنت',
    noteLabel: 'ملاحظة لوكالة GAM الخاصة بك (اختياري)',
    notePlaceholder: 'مثال: تجديد سنوي، يفضل الاتصال صباحاً...',
    requestBtn: 'طلب تجديد العقد بنفس الشروط',
    requesting: 'جاري إرسال الطلب...',
    alreadyRequested: (num, st) => `الطلب ${num} مسجل — الحالة: ${st}`,
    successMsg: 'تم إرسال طلب التجديد الخاص بك إلى وكالة GAM بنجاح.',
    errorMsg: 'تعذر تسجيل طلب التجديد حالياً.',
    statusLabels: {
      requested: 'مطلوب',
      in_progress: 'قيد المعالجة',
      approved: 'مقبول',
      completed: 'مكتمل',
      cancelled: 'ملغى',
    },
  },
}

export default function RenewalInfoModal({
  policyId,
  policyNumber,
  expiryDate,
  agencyName,
  activeRenewalStatus,
  activeRenewalNumber,
}: RenewalInfoModalProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(Boolean(activeRenewalStatus))
  const [error, setError] = useState('')
  const { t, locale } = useLanguage()
  const c = COPY[locale]
  const dateLocale = getDateLocale(locale)

  const formattedExpiryDate = expiryDate
    ? new Date(`${expiryDate}T12:00:00`).toLocaleDateString(dateLocale)
    : t('common.notProvidedF')

  async function handleSubmitRenewal() {
    setSubmitting(true)
    setError('')
    const supabase = createClient()

    const { error: rpcError } = await supabase.rpc('submit_renewal_request', {
      p_policy_id: policyId,
      p_request_type: 'same_terms',
      p_customer_note: note.trim() || null,
    })

    setSubmitting(false)

    if (rpcError) {
      setError(rpcError.message || c.errorMsg)
      return
    }

    setSubmitted(true)
    setNote('')
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] underline underline-offset-4 hover:text-[#174B2D]"
      >
        <span>{t('dash.renewalInfo')}</span>
        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251A]/60 p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="renewal-modal-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#DCE4DC] bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  {t('renewal.tag')}
                </p>
                <h2
                  id="renewal-modal-title"
                  className="mt-1 text-xl font-bold text-[#174B2D]"
                >
                  {t('renewal.title')}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t('dash.close')}
                className="p-1.5 text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 border border-[#E5EBE5] bg-[#F4F6F2] p-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#718075]">{t('dash.policyNumber')}</span>
                <span className="font-semibold text-[#174B2D]">
                  {policyNumber}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#718075]">{t('dash.expiryDate')}</span>
                <span className="font-semibold text-[#174B2D]">
                  {formattedExpiryDate}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#718075]">{t('renewal.agency')}</span>
                <span className="font-semibold text-[#174B2D]">
                  {agencyName || t('common.notProvidedF')}
                </span>
              </div>
            </div>

            <div className="mt-5 border-s-4 border-[#E7C85B] bg-[#FBF7E7] p-4">
              <p className="text-sm leading-6 text-[#65551D]">
                {t('renewal.body').replace('{date}', formattedExpiryDate)}
              </p>
            </div>

            {/* Direct Renewal Request Form */}
            <div className="mt-5 border border-[#DCE4DC] bg-[#FAFBF9] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
                {c.requestHeading}
              </p>

              {submitted ? (
                <div className="mt-3 flex items-start gap-2 border border-[#D5E6D5] bg-[#EFF7ED] p-3 text-xs font-medium text-[#176B3A]">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {activeRenewalNumber && activeRenewalStatus
                      ? c.alreadyRequested(
                          activeRenewalNumber,
                          c.statusLabels[activeRenewalStatus] ||
                            activeRenewalStatus
                        )
                      : c.successMsg}
                  </span>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#59685E]">
                      {c.noteLabel}
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={c.notePlaceholder}
                      maxLength={300}
                      className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-xs outline-none focus:border-[#176B3A]"
                    />
                  </div>
                  {error && <p className="text-xs text-red-700">{error}</p>}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitRenewal}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? c.requesting : c.requestBtn}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link
                href="/dashboard/quotes"
                onClick={() => setIsOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center border border-[#176B3A] bg-white px-4 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
              >
                {t('dash.newQuote')}
              </Link>

              <Link
                href={
                  agencyName
                    ? `/dashboard/agencies?agency=${encodeURIComponent(agencyName)}`
                    : '/dashboard/agencies'
                }
                onClick={() => setIsOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center border border-[#D5DED6] bg-white px-4 py-3 text-sm font-semibold text-[#26392D] transition hover:bg-[#F4F6F2]"
              >
                {t('dash.myAgency')}
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="mt-3 min-h-[42px] w-full border border-[#D5DED6] bg-[#FAFBF9] px-4 py-2.5 text-xs font-semibold text-[#59685E] transition hover:bg-[#F4F6F2]"
            >
              {t('dash.close')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
