'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function QuoteStatusControls({
  quoteId,
  currentStatus,
  currentNote,
}: {
  quoteId: string
  currentStatus: string
  currentNote: string | null
}) {
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [note, setNote] = useState(currentNote || '')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  async function handleUpdate() {
    setSaving(true)
    setMsg('')
    const supabase = createClient()
    const { error } = await supabase.rpc('staff_update_quote_status', {
      p_quote_id: quoteId,
      p_new_status: status,
      p_staff_note: note.trim() || null,
    })
    setSaving(false)
    if (!error) {
      setMsg('Mis à jour')
      router.refresh()
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-[#E5EBE5] pt-3 sm:flex-row sm:items-center">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs font-medium"
      >
        <option value="requested">Demandé</option>
        <option value="ready">Devis prêt (notifie le client)</option>
        <option value="converted">Abouti / Souscrit</option>
        <option value="cancelled">Annulé</option>
      </select>
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Proposition / note conseiller..."
        className="flex-1 border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs"
      />
      <button
        type="button"
        onClick={handleUpdate}
        disabled={saving}
        className="bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
      >
        {saving ? '...' : 'Enregistrer'}
      </button>
      {msg && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{msg}</span>
        </span>
      )}
    </div>
  )
}
