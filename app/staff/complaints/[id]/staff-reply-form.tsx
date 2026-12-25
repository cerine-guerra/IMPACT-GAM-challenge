
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function StaffReplyForm({
  complaintId,
}: {
  complaintId: string
}) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setError('')
    setSuccess('')

    const trimmedMessage = message.trim()

    if (trimmedMessage.length < 1 || trimmedMessage.length > 5000) {
      setError('Le message doit contenir entre 1 et 5000 caractères.')
      return
    }

    setLoading(true)

    const { data: messageId, error: replyError } = await supabase.rpc(
      'staff_reply_to_complaint',
      {
        p_complaint_id: complaintId,
        p_message: trimmedMessage,
      }
    )

    setLoading(false)

    if (replyError) {
      console.error('Staff reply error:', replyError.message)
      setError('Impossible d’envoyer votre réponse. Veuillez réessayer.')
      return
    }

    setMessage('')
    setSuccess('Votre réponse a été envoyée avec succès.')
    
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
            messageId,
            eventType: 'staff_reply',
          }),
        }
      )
    
      if (!notificationResponse.ok) {
        console.error('Customer reply notification failed.')
      }
    } catch (notificationError) {
      console.error('Customer reply notification error:', notificationError)
    }
    
    router.refresh()
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="text-lg font-bold text-gray-900">
        Répondre au client
      </h3>

      <p className="mt-1 text-sm text-gray-500">
        Votre réponse apparaîtra dans l’historique de la réclamation du client.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="staff-message"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Votre réponse
          </label>

          <textarea
            id="staff-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            maxLength={5000}
            placeholder="Rédigez votre réponse au client..."
            disabled={loading}
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#176B3A] focus:ring-2 focus:ring-[#176B3A]/10 disabled:bg-gray-100"
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {message.length}/5000
          </p>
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
          type="submit"
          disabled={loading || !message.trim()}
          className="rounded-lg bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Envoi en cours...' : 'Envoyer la réponse'}
        </button>
      </form>
    </section>
  )
}
