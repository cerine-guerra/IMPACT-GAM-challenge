
'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function ReplyForm({
  complaintId,
}: {
  complaintId: string
}) {
  const router = useRouter()

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess(false)

    const trimmedMessage = message.trim()

    if (!trimmedMessage || trimmedMessage.length > 5000) {
      setError('Votre message doit contenir entre 1 et 5000 caractères.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      const { error: replyError } = await supabase.rpc(
        'reply_to_complaint',
        {
          p_complaint_id: complaintId,
          p_message: trimmedMessage,
        }
      )

      if (replyError) {
        throw replyError
      }

      setMessage('')
      setSuccess(true)
      router.refresh()
    } catch (err) {
      console.error('Complaint reply error:', err)
      setError(
        'Impossible d’envoyer votre message. Veuillez réessayer.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      <div>
        <label
          htmlFor="complaint-reply"
          className="mb-2 block text-sm font-semibold text-[#174B2D]"
        >
          Votre message
        </label>

        <textarea
          id="complaint-reply"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={5000}
          required
          placeholder="Écrivez votre message ici..."
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm text-[#174B2D] outline-none focus:border-[#176B3A]"
        />

        <p className="mt-1 text-right text-xs text-[#718075]">
          {message.length}/5000
        </p>
      </div>

      {error && (
        <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Votre message a été envoyé avec succès.
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !message.trim()}
        className="bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Envoi en cours...' : 'Envoyer le message'}
      </button>
    </form>
  )
}
