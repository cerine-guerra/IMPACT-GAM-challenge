/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Policy = {
  id: string
  policy_number: string
  contract_type: string | null
}

export default function ComplaintForm({
  policies,
}: {
  policies: Policy[]
}) {
  const router = useRouter()

  const [category, setCategory] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [policyId, setPolicyId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!category || subject.trim().length < 3 || description.trim().length < 10) {
      setError('Veuillez remplir correctement tous les champs obligatoires.')
      return
    }

    setLoading(true)

    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()

    const { data, error: submitError } = await supabase.rpc(
      'submit_complaint',
      {
        p_category: category,
        p_subject: subject.trim(),
        p_description: description.trim(),
        p_policy_id: policyId || null,
      }
    )

    if (submitError || !data) {
      setError(
        submitError?.message || 'Impossible de soumettre votre réclamation.'
      )
      setLoading(false)
      return
    }

    // The complaint has already been saved successfully.
    // Email failure must not prevent the customer from accessing it.
    let notificationStatus = 'failed'
    
    try {
      const response = await fetch('/api/complaints/notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          complaintId: data,
        }),
      })
    
      if (response.ok) {
        notificationStatus = 'sent'
      }
    } catch (notificationError) {
      console.error('Complaint notification error:', notificationError)
    }
    
    router.push(
      `/dashboard/complaints/${data}?notification=${notificationStatus}`
    )
    router.refresh()
}

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          Catégorie de réclamation *
        </label>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        >
          <option value="">Sélectionnez une catégorie</option>
          <option value="contract">Contrat d'assurance</option>
          <option value="claim">Gestion d'un sinistre</option>
          <option value="payment">Paiement et facturation</option>
          <option value="customer_service">Service client</option>
          <option value="other">Autre demande</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          Contrat concerné
        </label>

        <select
          value={policyId}
          onChange={(e) => setPolicyId(e.target.value)}
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        >
          <option value="">Aucun contrat spécifique</option>

          {policies.map((policy) => (
            <option key={policy.id} value={policy.id}>
              {policy.policy_number}
              {policy.contract_type ? ` — ${policy.contract_type}` : ''}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          Objet *
        </label>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          minLength={3}
          maxLength={150}
          required
          placeholder="Résumez votre réclamation"
          className="w-full border border-[#D5DED6] px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        />
        <p className="mt-1 text-xs text-[#89958C]">
          3 à 150 caractères.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          Description détaillée *
        </label>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={10}
          maxLength={5000}
          required
          rows={7}
          placeholder="Expliquez votre situation et précisez les informations utiles..."
          className="w-full resize-y border border-[#D5DED6] px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        />
        <p className="mt-1 text-xs text-[#89958C]">
          10 à 5 000 caractères.
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="border-t border-[#E5EBE5] pt-5">
        <p className="mb-5 text-xs leading-5 text-[#718075]">
          Votre réclamation sera enregistrée dans votre espace client.
          Sa soumission ne signifie pas qu'elle a déjà été traitée.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? 'Envoi en cours...' : 'Soumettre ma réclamation'}
        </button>
      </div>
    </form>
  )
}
