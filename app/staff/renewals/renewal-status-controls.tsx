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
    requested: string
    inProgress: string
    approved: string
    completed: string
    cancelled: string
    placeholder: string
    save: string
    updated: string
  }
> = {
  fr: {
    requested: 'Demandé',
    inProgress: 'En cours',
    approved: 'Approuvé',
    completed: 'Finalisé / Renouvelé',
    cancelled: 'Annulé',
    placeholder: 'Note agence / conseiller...',
    save: 'Enregistrer',
    updated: 'Mis à jour',
  },
  en: {
    requested: 'Requested',
    inProgress: 'In progress',
    approved: 'Approved',
    completed: 'Completed / Renewed',
    cancelled: 'Cancelled',
    placeholder: 'Agency / advisor note...',
    save: 'Save',
    updated: 'Updated',
  },
  ar: {
    requested: 'مطلوب',
    inProgress: 'قيد المعالجة',
    approved: 'مقبول',
    completed: 'مكتمل / مجدّد',
    cancelled: 'ملغى',
    placeholder: 'ملاحظة الوكالة / المستشار...',
    save: 'حفظ',
    updated: 'تم التحديث',
  },
}

export default function RenewalStatusControls({
  requestId,
  currentStatus,
  currentNote,
}: {
  requestId: string
  currentStatus: string
  currentNote: string | null
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const [status, setStatus] = useState(currentStatus)
  const [note, setNote] = useState(currentNote || '')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  async function save() {
    setSaving(true)
    setMsg('')
    const supabase = createClient()
    const { error } = await supabase.rpc('staff_update_renewal_request', {
      p_request_id: requestId,
      p_new_status: status,
      p_staff_note: note.trim() || null,
    })
    setSaving(false)
    if (!error) {
      setMsg(c.updated)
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
        <option value="requested">{c.requested}</option>
        <option value="in_progress">{c.inProgress}</option>
        <option value="approved">{c.approved}</option>
        <option value="completed">{c.completed}</option>
        <option value="cancelled">{c.cancelled}</option>
      </select>
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={c.placeholder}
        className="flex-1 border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs"
      />
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="min-h-[36px] bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
      >
        {saving ? '...' : c.save}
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
