'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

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

    setMessage('Statut mis à jour et client notifié.')
    router.refresh()
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-[#E5EBE5] pt-3 sm:flex-row sm:items-center">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#174B2D]"
      >
        <option value="pending">En attente</option>
        <option value="under_review">En cours de vérification</option>
        <option value="approved">Validé</option>
        <option value="rejected">Refusé — à remplacer</option>
      </select>

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note pour le client (facultatif)..."
        className="flex-1 border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs"
      />

      <button
        type="button"
        onClick={saveReview}
        disabled={saving}
        className="bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
      >
        {saving ? '...' : 'Enregistrer'}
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
