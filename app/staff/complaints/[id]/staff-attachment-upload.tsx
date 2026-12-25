'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

const COPY: Record<
  Locale,
  {
    formatErr: string
    sizeErr: string
    sentOk: string
    uploadErr: string
    heading: string
    sending: string
    attachBtn: string
  }
> = {
  fr: {
    formatErr: 'Format non autorisé (PDF, JPG, PNG, WEBP).',
    sizeErr: 'Taille maximale : 10 Mo.',
    sentOk: 'Document envoyé au client avec succès.',
    uploadErr: 'Erreur lors du téléversement.',
    heading: 'Envoyer un document au client (Call Center / GAM)',
    sending: 'Envoi...',
    attachBtn: 'Joindre un document GAM',
  },
  en: {
    formatErr: 'Unsupported format (PDF, JPG, PNG, WEBP).',
    sizeErr: 'Maximum size: 10 MB.',
    sentOk: 'Document sent to customer successfully.',
    uploadErr: 'Error while uploading.',
    heading: 'Send a document to customer (Call Center / GAM)',
    sending: 'Sending...',
    attachBtn: 'Attach GAM document',
  },
  ar: {
    formatErr: 'صيغة غير مسموحة (PDF، JPG، PNG، WEBP).',
    sizeErr: 'الحد الأقصى للحجم: 10 ميغابايت.',
    sentOk: 'تم إرسال الوثيقة للزبون بنجاح.',
    uploadErr: 'حدث خطأ أثناء الرفع.',
    heading: 'إرسال وثيقة إلى الزبون (مركز الاتصال / GAM)',
    sending: 'جاري الإرسال...',
    attachBtn: 'إرفاق وثيقة GAM',
  },
}

export default function StaffAttachmentUpload({
  complaintId,
}: {
  complaintId: string
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(c.formatErr)
      return
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      setError(c.sizeErr)
      return
    }

    setLoading(true)
    const supabase = createClient()

    try {
      const safeName = file.name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-100)

      const storagePath = `staff/${complaintId}/${crypto.randomUUID()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('complaint-attachments')
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        })

      if (uploadError) throw uploadError

      const { error: regError } = await supabase.rpc(
        'staff_register_complaint_attachment',
        {
          p_complaint_id: complaintId,
          p_file_name: file.name.slice(0, 255),
          p_storage_path: storagePath,
          p_mime_type: file.type,
          p_file_size_bytes: file.size,
        }
      )

      if (regError) {
        await supabase.storage
          .from('complaint-attachments')
          .remove([storagePath])
        throw regError
      }

      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      setSuccess(c.sentOk)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : c.uploadErr)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleUpload}
      className="mt-5 space-y-3 border-t border-gray-100 pt-4"
    >
      <p className="text-sm font-semibold text-[#174B2D]">{c.heading}</p>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="w-full border border-[#D5DED6] bg-white p-2.5 text-xs"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      {success && (
        <p className="flex items-center gap-1.5 text-xs text-[#176B3A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}
      <button
        type="submit"
        disabled={loading || !file}
        className="min-h-[40px] bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
      >
        {loading ? c.sending : c.attachBtn}
      </button>
    </form>
  )
}
