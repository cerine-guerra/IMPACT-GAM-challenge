/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, X } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'

type RenewalInfoModalProps = {
  policyNumber: string
  expiryDate: string | null
  agencyName: string | null
}

export default function RenewalInfoModal({
  policyNumber,
  expiryDate,
  agencyName,
}: RenewalInfoModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { t } = useLanguage()

  const formattedExpiryDate = expiryDate
    ? new Date(`${expiryDate}T12:00:00`).toLocaleDateString('fr-FR')
    : 'Non renseignée'

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] underline underline-offset-4 hover:text-[#174B2D]"
      >
        <span>{t('dash.renewalInfo')}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
            className="w-full max-w-lg border border-[#DCE4DC] bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  GAM Assurance · Renouvellement
                </p>
                <h2
                  id="renewal-modal-title"
                  className="mt-1 text-xl font-bold text-[#174B2D]"
                >
                  Renouveler votre contrat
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
                <span className="text-[#718075]">Numéro de police</span>
                <span className="font-semibold text-[#174B2D]">{policyNumber}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#718075]">Date d'expiration</span>
                <span className="font-semibold text-[#174B2D]">
                  {formattedExpiryDate}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#718075]">Agence de suivi</span>
                <span className="font-semibold text-[#174B2D]">
                  {agencyName || 'Agence non renseignée'}
                </span>
              </div>
            </div>

            <div className="mt-5 border-l-4 border-[#E7C85B] bg-[#FBF7E7] p-4">
              <p className="text-sm leading-6 text-[#65551D]">
                Bonjour, votre contrat arrive à expiration le{' '}
                <strong>{formattedExpiryDate}</strong>. Si vous souhaitez
                modifier vos garanties, cliquez sur <strong>Nouveau devis</strong>.
                Si vous souhaitez garder le même contrat, cliquez sur{' '}
                <strong>Mon agence</strong> pour localiser votre agence GAM.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link
                href="/dashboard/quotes"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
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
                className="inline-flex min-h-[44px] items-center justify-center border border-[#176B3A] bg-white px-4 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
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
