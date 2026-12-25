'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const COPY: Record<
  Locale,
  {
    lenErr: string
    sendErr: string
    sentOk: string
    title: string
    sub: string
    label: string
    placeholder: string
    sending: string
    sendBtn: string
  }
> = {
  fr: {
    lenErr: 'Le message doit contenir entre 1 et 5000 caractères.',
    sendErr: 'Impossible d’envoyer votre réponse. Veuillez réessayer.',
    sentOk: 'Votre réponse a été envoyée avec succès.',
    title: 'Répondre au client',
    sub: 'Votre réponse apparaîtra dans l’historique de la réclamation du client.',
    label: 'Votre réponse',
    placeholder: 'Rédigez votre réponse au client...',
    sending: 'Envoi en cours...',
    sendBtn: 'Envoyer la réponse',
  },
  en: {
    lenErr: 'The message must be between 1 and 5,000 characters.',
    sendErr: 'Unable to send your reply. Please try again.',
    sentOk: 'Your reply was sent successfully.',
    title: 'Reply to customer',
    sub: 'Your reply will appear in the customer’s complaint history.',
    label: 'Your reply',
    placeholder: 'Write your reply to the customer...',
    sending: 'Sending...',
    sendBtn: 'Send reply',
  },
  ar: {
    lenErr: 'يجب أن تتراوح الرسالة بين 1 و 5000 حرف.',
    sendErr: 'تعذر إرسال ردّك. يرجى المحاولة مجدداً.',
    sentOk: 'تم إرسال ردّك بنجاح.',
    title: 'الرد على الزبون',
    sub: 'سيظهر ردّك في سجل محادثات الشكوى لدى الزبون.',
    label: 'ردّك',
    placeholder: 'اكتب ردّك للزبون هنا...',
    sending: 'جاري الإرسال...',
    sendBtn: 'إرسال الرد',
  },
}

export default function StaffReplyForm({
  complaintId,
}: {
  complaintId: string
}) {
  const { locale } = useLanguage()
  const c = COPY[locale]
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
      setError(c.lenErr)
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
      setError(c.sendErr)
      return
    }

    setMessage('')
    setSuccess(c.sentOk)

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
    <section className="border border-[#DCE4DC] bg-white p-6">
      <h3 className="text-lg font-bold text-[#174B2D]">{c.title}</h3>

      <p className="mt-1 text-sm text-[#718075]">{c.sub}</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="staff-message"
            className="mb-2 block text-sm font-medium text-[#174B2D]"
          >
            {c.label}
          </label>

          <textarea
            id="staff-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            maxLength={5000}
            placeholder={c.placeholder}
            disabled={loading}
            required
            className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm text-[#17251C] outline-none placeholder:text-gray-400 focus:border-[#176B3A] disabled:bg-gray-100"
          />

          <p className="mt-1 text-end text-xs text-gray-400">
            {message.length}/5000
          </p>
        </div>

        {error && (
          <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="min-h-[44px] bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? c.sending : c.sendBtn}
        </button>
      </form>
    </section>
  )
}
