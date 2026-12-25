/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const statuses = [
  { value: 'received', label: 'Reçue' },
  { value: 'under_review', label: 'En cours de traitement' },
  { value: 'awaiting_customer', label: 'En attente du client' },
  { value: 'resolved', label: 'Résolue' },
  { value: 'closed', label: 'Clôturée' },
]

export default function StaffStatusForm({
  complaintId,
  currentStatus,
}: {
  complaintId: string
  currentStatus: string
}) {
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const router = useRouter()
  const supabase = createClient()

  async function handleUpdate() {
    setError('')
    setSuccess('')

    if (status === currentStatus) {
      setError('Veuillez sélectionner un nouveau statut.')
      return
    }

    setLoading(true)

    const { error: updateError } = await supabase.rpc(
      'staff_update_complaint_status',
      {
        p_complaint_id: complaintId,
        p_new_status: status,
      }
    )

    setLoading(false)

    if (updateError) {
      console.error('Status update error:', updateError.message)
      setError('Impossible de modifier le statut. Veuillez réessayer.')
      setStatus(currentStatus)
      return
    }

    setSuccess('Le statut a été mis à jour avec succès.')
    
    try {
        const notificationResponse = await fetch(
        '/api/complaints/staff-notification',
        {
            method: 'POST',
          headers: {
            'Content-Type': 'application/json',
        },
          body: JSON.stringify({
            complaintId,
            eventType: 'status_update',
        }),
        }
    )
    

      if (!notificationResponse.ok) {
        console.error('Customer status notification failed.')
    }
    } catch (notificationError) {
        console.error('Customer status notification error:', notificationError)
    }
    
    router.refresh()
  }

  if (currentStatus === 'closed') {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h3 className="text-lg font-bold text-gray-900">
          Gestion du statut
        </h3>
        <p className="mt-3 text-sm text-gray-600">
          Cette réclamation est clôturée. Son statut ne peut plus être modifié.
        </p>
      </section>
    )
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="text-lg font-bold text-gray-900">
        Gestion du statut
      </h3>

      <p className="mt-1 text-sm text-gray-500">
        Modifiez l'état de traitement de cette réclamation.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="complaint-status"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Nouveau statut
          </label>

          <select
            id="complaint-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#176B3A] disabled:bg-gray-100"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={handleUpdate}
          disabled={loading || status === currentStatus}
          className="rounded-lg bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Mise à jour...' : 'Enregistrer le statut'}
        </button>
      </div>
    </section>
  )
}
