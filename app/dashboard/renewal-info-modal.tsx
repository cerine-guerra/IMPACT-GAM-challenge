/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState } from 'react'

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

  const formattedExpiryDate = expiryDate
    ? new Date(`${expiryDate}T12:00:00`).toLocaleDateString('fr-FR')
    : 'Non renseignée'

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="text-sm font-semibold text-[#176B3A] underline underline-offset-4 hover:text-[#174B2D]"
      >
        Informations sur le renouvellement
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="renewal-modal-title"
            className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E9E3E]">
                  GAM Assurance
                </p>
                <h2
                  id="renewal-modal-title"
                  className="mt-1 text-xl font-bold text-gray-900"
                >
                  Informations sur le renouvellement
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer"
                className="rounded-lg px-2 py-1 text-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-lg bg-[#F4F6F2] p-4 text-sm">
              <div>
                <p className="text-gray-500">Numéro de police</p>
                <p className="font-semibold text-gray-900">{policyNumber}</p>
              </div>

              <div>
                <p className="text-gray-500">Date d'expiration</p>
                <p className="font-semibold text-gray-900">
                  {formattedExpiryDate}
                </p>
              </div>

              <div>
                <p className="text-gray-500">Agence</p>
                <p className="font-semibold text-gray-900">
                  {agencyName || 'Agence non renseignée'}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                À propos de votre renouvellement
              </p>
              <p className="mt-2 text-sm leading-6 text-amber-800">
                Pour connaître les modalités de renouvellement de votre
                contrat, veuillez contacter votre agence GAM. Son équipe
                pourra vous communiquer les démarches et les documents
                nécessaires.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="mt-5 w-full rounded-lg bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  )
}
