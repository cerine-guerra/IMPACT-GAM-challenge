'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const COPY: Record<
  Locale,
  {
    lenErr: string
    sendErr: string
    label: string
    placeholder: string
    sentOk: string
    sending: string
    sendBtn: string
  }
> = {
  fr: {
    lenErr: 'Votre message doit contenir entre 1 et 5000 caractères.',
    sendErr: 'Impossible d’envoyer votre message. Veuillez réessayer.',
    label: 'Votre message',
    placeholder: 'Écrivez votre message ici...',
    sentOk: 'Votre message a été envoyé avec succès.',
    sending: 'Envoi en cours...',
    sendBtn: 'Envoyer le message',
  },
  en: {
    lenErr: 'Your message must be between 1 and 5,000 characters.',
    sendErr: 'Unable to send your message. Please try again.',
    label: 'Your message',
    placeholder: 'Write your message here...',
    sentOk: 'Your message was sent successfully.',
    sending: 'Sending...',
    sendBtn: 'Send message',
  },
  ar: {
    lenErr: 'يجب أن تتراوح رسالتك بين 1 و 5000 حرف.',
    sendErr: 'تعذر إرسال رسالتك. يرجى المحاولة مجدداً.',
    label: 'رسالتك',
    placeholder: 'اكتب رسالتك هنا...',
    sentOk: 'تم إرسال رسالتك بنجاح.',
    sending: 'جاري الإرسال...',
    sendBtn: 'إرسال الرسالة',
  },
}

export default function ReplyForm({ complaintId }: { complaintId: string }) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]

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
      setError(c.lenErr)
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      const { error: replyError } = await supabase.rpc('reply_to_complaint', {
        p_complaint_id: complaintId,
        p_message: trimmedMessage,
      })

      if (replyError) {
        throw replyError
      }

      setMessage('')
      setSuccess(true)
      router.refresh()
    } catch (err) {
      console.error('Complaint reply error:', err)
      setError(c.sendErr)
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
          {c.label}
        </label>

        <textarea
          id="complaint-reply"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={5000}
          required
          placeholder={c.placeholder}
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm text-[#174B2D] outline-none focus:border-[#176B3A]"
        />

        <p className="mt-1 text-end text-xs text-[#718075]">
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
          {c.sentOk}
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
  )
}
