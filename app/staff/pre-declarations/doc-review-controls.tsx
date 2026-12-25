'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const COPY: Record<
  Locale,
  {
    pending: string
    underReview: string
    approved: string
    rejected: string
    notePlaceholder: string
    save: string
    savedMsg: string
  }
> = {
  fr: {
    pending: 'En attente',
    underReview: 'En cours de vérification',
    approved: 'Validé',
    rejected: 'Refusé — à remplacer',
    notePlaceholder: 'Note pour le client (facultatif)...',
    save: 'Enregistrer',
    savedMsg: 'Statut mis à jour et client notifié.',
  },
  en: {
    pending: 'Pending',
    underReview: 'Under review',
    approved: 'Approved',
    rejected: 'Rejected — replace',
    notePlaceholder: 'Note for customer (optional)...',
    save: 'Save',
    savedMsg: 'Status updated and customer notified.',
  },
  ar: {
    pending: 'قيد الانتظار',
    underReview: 'قيد التحقق',
    approved: 'معتمدة',
    rejected: 'مرفوضة — للاستبدال',
    notePlaceholder: 'ملاحظة للزبون (اختياري)...',
    save: 'حفظ',
    savedMsg: 'تم تحديث الحالة وإشعار الزبون.',
  },
}

export default function DocReviewControls({
  documentId,
  currentStatus,
  currentNote,
}: {
  documentId: string
  currentStatus: string
  currentNote: string | null
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]

  const [status, setStatus] = useState(currentStatus)
  const [note, setNote] = useState(currentNote || '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function saveReview() {
    setSaving(true)
    setMessage('')
    setError('')

    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc(
      'staff_update_pre_declaration_document_status',
      {
        p_document_id: documentId,
        p_new_status: status,
        p_reviewer_note: note.trim() || null,
      }
    )

    setSaving(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }

    setMessage(c.savedMsg)
    router.refresh()
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-[#E5EBE5] pt-3 sm:flex-row sm:items-center">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#174B2D]"
      >
        <option value="pending">{c.pending}</option>
        <option value="under_review">{c.underReview}</option>
        <option value="approved">{c.approved}</option>
        <option value="rejected">{c.rejected}</option>
      </select>

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={c.notePlaceholder}
        className="flex-1 border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs"
      />

      <button
        type="button"
        onClick={saveReview}
        disabled={saving}
        className="min-h-[36px] bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
      >
        {saving ? '...' : c.save}
      </button>

      {message && (
        <span className="inline-flex items-center gap-1 text-xs text-[#176B3A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </span>
      )}
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  )
}
