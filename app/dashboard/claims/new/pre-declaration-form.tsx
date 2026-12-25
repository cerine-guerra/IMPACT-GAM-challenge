/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CheckCircle2, MapPin, Phone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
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
  const [policyNumber, setPolicyNumber] = useState(
    policies[0]?.policy_number || ''
  )
  const [incidentDate, setIncidentDate] = useState('')
  const [incidentLocation, setIncidentLocation] = useState('')
  const [comments, setComments] = useState('')

  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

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
      setError('La géolocalisation n’est pas prise en charge par ce navigateur.')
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
            : `Position GPS : ${lat}, ${lng}`
        )
        setLocating(false)
      },
      () => {
        setError(
          'Impossible de récupérer votre position GPS. Vous pouvez saisir le lieu manuellement.'
        )
        setLocating(false)
      },
      { timeout: 8000 }
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!incidentDate) {
      setError('Veuillez renseigner la date de l’incident.')
      return
    }

    if (
      !isDateRangeValid ||
      incidentDate < minimumDate ||
      incidentDate > maximumDate
    ) {
      setError(
        'La date doit être comprise entre la date de début du contrat et sa date de fin, sans dépasser aujourd’hui.'
      )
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
      setError(
        submissionError?.message ||
          'Une erreur est survenue lors de votre demande.'
      )
      return
    }

    const declarationId = data as string
    setReference(declarationId)
    setNotificationStatus('sending')

    try {
      const response = await fetch('/api/pre-declarations/notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ declarationId }),
      })

      const result = await response.json()

      if (response.ok && result.success === true) {
        setNotificationStatus('sent')
      } else {
        console.error('Notification error:', result)
        setNotificationStatus('failed')
      }
    } catch (notificationError) {
      console.error('Notification request failed:', notificationError)
      setNotificationStatus('failed')
    }

    setLoading(false)
  }

  if (reference) {
    return (
      <section className="mt-8 space-y-6 border border-[#DCE4DC] bg-white p-7">
        <div className="flex h-12 w-12 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#174B2D]">
            Pré-déclaration enregistrée
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#718075]">
            Votre pré-déclaration a bien été enregistrée pour le contrat{' '}
            <strong>{policyNumber}</strong>.
          </p>
        </div>

        <div className="border border-[#DCE4DC] bg-[#F4F6F2] p-4">
          <p className="text-xs font-semibold uppercase text-[#718075]">
            Référence de votre demande
          </p>
          <p className="mt-2 break-all font-bold text-[#174B2D]">{reference}</p>
        </div>

        {/* Email notification status */}
        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-sm font-semibold text-[#174B2D]">
            Notification à l'agence par e-mail
          </p>

          {notificationStatus === 'sending' && (
            <p className="mt-2 text-sm text-[#718075]">
              Envoi de la notification en cours...
            </p>
          )}

          {notificationStatus === 'sent' && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#176B3A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Notification transmise avec succès à l'agence{' '}
                {selectedPolicy?.agency_name || 'concernée'}.
              </span>
            </p>
          )}

          {notificationStatus === 'failed' && (
            <p className="mt-2 text-sm text-red-700">
              Votre pré-déclaration est enregistrée, mais la notification par
              e-mail n'a pas pu être envoyée. Votre demande reste sauvegardée.
            </p>
          )}
        </div>

        {/* Expected documents checklist + upload */}
        <div className="border border-[#DCE4DC] p-5">
          <PreDeclarationDocChecklist
            declarationId={reference}
            policyNumber={policyNumber}
            contractType={selectedPolicy?.contract_type || null}
            initialDocuments={[]}
          />
        </div>

        {/* Mandatory 6 working days warning (GAM V1 p.8) */}
        <div className="border-l-4 border-red-600 bg-red-50 p-4">
          <p className="font-bold text-red-800">
            Important : démarche obligatoire
          </p>
          <p className="mt-2 text-sm leading-6 text-red-800">
            Nous vous informons que vous disposez de{' '}
            <strong>6 jours ouvrables</strong> pour vous déplacer vers une
            agence GAM la plus proche pour déclarer officiellement votre
            sinistre.
          </p>
        </div>

        {/* Two GAM V1 post-submission action buttons */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href="/dashboard/agencies"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>Agence la plus proche</span>
          </Link>
          <Link
            href="/dashboard/agencies#assistance"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#176B3A] bg-white px-5 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Appeler l'assistance routière</span>
          </Link>
        </div>

        <div className="flex items-center justify-between border-t border-[#E5EBE5] pt-4 text-xs text-[#718075]">
          <span>
            Cette pré-déclaration ne constitue pas une déclaration officielle de
            sinistre.
          </span>
          <Link
            href="/dashboard/claims"
            className="font-semibold text-[#176B3A] underline"
          >
            Voir mes sinistres →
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
      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          Informations de l'assuré
        </h2>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            Nom et prénom
          </label>
          <input
            value={fullName}
            readOnly
            className="w-full border border-[#DCE4DC] bg-[#F4F6F2] px-4 py-3 text-sm text-[#718075]"
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">Contrat concerné</h2>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            Numéro de police
          </label>

          <select
            value={policyNumber}
            onChange={(e) => setPolicyNumber(e.target.value)}
            required
            className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
          >
            {policies.map((policy) => (
              <option key={policy.policy_number} value={policy.policy_number}>
                {policy.policy_number}
                {policy.contract_type ? ` — ${policy.contract_type}` : ''}
              </option>
            ))}
          </select>
        </div>

        {selectedPolicy && (
          <div className="mt-3 space-y-1 text-sm text-[#718075]">
            <p>Type de contrat : {selectedPolicy.contract_type || 'Non renseigné'}</p>
            <p>Agence : {selectedPolicy.agency_name || 'Non renseignée'}</p>
            <p>
              Immatriculation :{' '}
              {selectedPolicy.vehicle_registration || 'Non renseignée'}
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          Informations sur l'incident
        </h2>

        <div className="mt-4 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              Date de l'incident
            </label>

            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              min={minimumDate}
              max={maximumDate}
              required
              disabled={!isDateRangeValid}
              className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A] disabled:bg-[#F4F6F2]"
            />

            {!isDateRangeValid && (
              <p className="mt-2 text-sm text-red-600">
                Les dates de validité de ce contrat ne permettent pas de
                sélectionner une date d'incident.
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="block text-sm font-semibold text-[#435449]">
                Lieu de l'incident
              </label>
              <button
                type="button"
                onClick={detectGpsLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 border border-[#D5DED6] bg-[#F8FAF7] px-3 py-1.5 text-xs font-semibold text-[#176B3A] transition hover:bg-[#EDF5EC]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {locating ? 'Localisation...' : 'Utiliser ma position GPS'}
                </span>
              </button>
            </div>

            <input
              type="text"
              value={incidentLocation}
              onChange={(e) => setIncidentLocation(e.target.value)}
              maxLength={500}
              required
              placeholder="Indiquez la ville, l'adresse ou utilisez le GPS..."
              className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              Commentaires complémentaires
            </label>

            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              maxLength={5000}
              rows={5}
              placeholder="Décrivez brièvement les circonstances de l'incident..."
              className="w-full resize-y border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>
      </section>

      <div className="border-l-4 border-amber-500 bg-amber-50 p-4">
        <p className="font-bold text-amber-900">
          Important : démarche obligatoire
        </p>
        <p className="mt-2 text-sm leading-6 text-amber-800">
          Après l'envoi de votre pré-déclaration, vous pourrez déposer les
          pièces justificatives attendues en ligne, puis vous devrez vous
          présenter à l'agence GAM la plus proche dans un délai de six jours
          ouvrables afin de procéder à la déclaration officielle.
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Une erreur est survenue : {error}
        </div>
      )}

      <div className="border-t border-[#E5EBE5] pt-5">
        <button
          type="submit"
          disabled={loading || !policyNumber}
          className="w-full bg-[#176B3A] px-5 py-3 font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Envoi en cours...' : 'Envoyer ma pré-déclaration'}
        </button>
      </div>
    </form>
  )
}
