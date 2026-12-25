'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const STATUSES: Record<Locale, { value: string; label: string }[]> = {
  fr: [
    { value: 'received', label: 'Reçue' },
    { value: 'under_review', label: 'En cours de traitement' },
    { value: 'awaiting_customer', label: 'En attente du client' },
    { value: 'resolved', label: 'Résolue' },
    { value: 'closed', label: 'Clôturée' },
  ],
  en: [
    { value: 'received', label: 'Received' },
    { value: 'under_review', label: 'Under review' },
    { value: 'awaiting_customer', label: 'Awaiting customer' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
  ],
  ar: [
    { value: 'received', label: 'مُستلمة' },
    { value: 'under_review', label: 'قيد المعالجة' },
    { value: 'awaiting_customer', label: 'بانتظار الزبون' },
    { value: 'resolved', label: 'تم حلّها' },
    { value: 'closed', label: 'مغلقة' },
  ],
}

const COPY: Record<
  Locale,
  {
    sameErr: string
    updateErr: string
    updatedOk: string
    title: string
    closedNote: string
    sub: string
    label: string
    updating: string
    saveBtn: string
  }
> = {
  fr: {
    sameErr: 'Veuillez sélectionner un nouveau statut.',
    updateErr: 'Impossible de modifier le statut. Veuillez réessayer.',
    updatedOk: 'Le statut a été mis à jour avec succès.',
    title: 'Gestion du statut',
    closedNote:
      'Cette réclamation est clôturée. Son statut ne peut plus être modifié.',
    sub: 'Modifiez l’état de traitement de cette réclamation.',
    label: 'Nouveau statut',
    updating: 'Mise à jour...',
    saveBtn: 'Enregistrer le statut',
  },
  en: {
    sameErr: 'Please select a new status.',
    updateErr: 'Unable to update status. Please try again.',
    updatedOk: 'Status updated successfully.',
    title: 'Status management',
    closedNote: 'This complaint is closed. Its status can no longer be changed.',
    sub: 'Update the processing status of this complaint.',
    label: 'New status',
    updating: 'Updating...',
    saveBtn: 'Save status',
  },
  ar: {
    sameErr: 'يرجى اختيار حالة جديدة.',
    updateErr: 'تعذر تحديث الحالة. يرجى المحاولة مجدداً.',
    updatedOk: 'تم تحديث الحالة بنجاح.',
    title: 'إدارة الحالة',
    closedNote: 'هذه الشكوى مغلقة. لا يمكن تعديل حالتها بعد الآن.',
    sub: 'قم بتحديث حالة معالجة هذه الشكوى.',
    label: 'الحالة الجديدة',
    updating: 'جاري التحديث...',
    saveBtn: 'حفظ الحالة',
  },
}

export default function StaffStatusForm({
  complaintId,
  currentStatus,
}: {
  complaintId: string
  currentStatus: string
}) {
  const { locale } = useLanguage()
  const c = COPY[locale]
  const statuses = STATUSES[locale]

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
      setError(c.sameErr)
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
      setError(c.updateErr)
      setStatus(currentStatus)
      return
    }

    setSuccess(c.updatedOk)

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
      <section className="border border-[#DCE4DC] bg-white p-6">
        <h3 className="text-lg font-bold text-[#174B2D]">{c.title}</h3>
        <p className="mt-3 text-sm text-[#718075]">{c.closedNote}</p>
      </section>
    )
  }

  return (
    <section className="border border-[#DCE4DC] bg-white p-6">
      <h3 className="text-lg font-bold text-[#174B2D]">{c.title}</h3>

      <p className="mt-1 text-sm text-[#718075]">{c.sub}</p>

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="complaint-status"
            className="mb-2 block text-sm font-medium text-[#174B2D]"
          >
            {c.label}
          </label>

          <select
            id="complaint-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={loading}
            className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm text-[#17251C] outline-none focus:border-[#176B3A] disabled:bg-gray-100"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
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
          type="button"
          onClick={handleUpdate}
          disabled={loading || status === currentStatus}
          className="min-h-[44px] bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? c.updating : c.saveBtn}
        </button>
      </div>
    </section>
  )
}
