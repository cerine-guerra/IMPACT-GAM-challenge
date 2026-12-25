'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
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

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp']

const COPY: Record<
  Locale,
  {
    selectFileErr: string
    formatErr: string
    sizeErr: string
    sessionErr: string
    uploadErr: string
    successMsg: string
    label: string
    hint: string
    selectedFile: string
    uploading: string
    uploadBtn: string
  }
> = {
  fr: {
    selectFileErr: 'Veuillez sélectionner un fichier.',
    formatErr: 'Format non autorisé. Utilisez PDF, JPG, PNG ou WEBP.',
    sizeErr: 'Le fichier doit avoir une taille inférieure à 10 Mo.',
    sessionErr: 'Votre session a expiré. Veuillez vous reconnecter.',
    uploadErr: 'Impossible de téléverser ce fichier. Veuillez réessayer.',
    successMsg: 'Votre pièce jointe a été ajoutée avec succès.',
    label: 'Sélectionner un document',
    hint: 'Formats acceptés : PDF, JPG, PNG, WEBP. Taille maximale : 10 Mo.',
    selectedFile: 'Fichier sélectionné',
    uploading: 'Téléversement en cours...',
    uploadBtn: 'Ajouter la pièce jointe',
  },
  en: {
    selectFileErr: 'Please select a file.',
    formatErr: 'Unsupported format. Please use PDF, JPG, PNG, or WEBP.',
    sizeErr: 'File size must be under 10 MB.',
    sessionErr: 'Your session expired. Please sign in again.',
    uploadErr: 'Unable to upload this file. Please try again.',
    successMsg: 'Your attachment was uploaded successfully.',
    label: 'Select a document',
    hint: 'Accepted formats: PDF, JPG, PNG, WEBP. Max size: 10 MB.',
    selectedFile: 'Selected file',
    uploading: 'Uploading...',
    uploadBtn: 'Upload attachment',
  },
  ar: {
    selectFileErr: 'يرجى اختيار ملف.',
    formatErr: 'صيغة غير مسموحة. استخدم PDF أو JPG أو PNG أو WEBP.',
    sizeErr: 'يجب أن يكون حجم الملف أقل من 10 ميغابايت.',
    sessionErr: 'انتهت جلستك. يرجى تسجيل الدخول مجدداً.',
    uploadErr: 'تعذر رفع هذا الملف. يرجى المحاولة مرة أخرى.',
    successMsg: 'تمت إضافة المرفق بنجاح.',
    label: 'اختر وثيقة',
    hint: 'الصيغ المقبولة: PDF و JPG و PNG و WEBP. الحد الأقصى: 10 ميغابايت.',
    selectedFile: 'الملف المحدد',
    uploading: 'جاري الرفع...',
    uploadBtn: 'إضافة المرفق',
  },
}

export default function AttachmentUpload({
  complaintId,
}: {
  complaintId: string
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!file) {
      setError(c.selectFileErr)
      return
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || ''

    if (
      !ALLOWED_TYPES.includes(file.type) ||
      !ALLOWED_EXTENSIONS.includes(extension)
    ) {
      setError(c.formatErr)
      return
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      setError(c.sizeErr)
      return
    }

    setLoading(true)

    const supabase = createClient()

    let storagePath = ''

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error(c.sessionErr)
      }

      const safeName = file.name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-100)

      const uniqueName = `${crypto.randomUUID()}-${safeName}`

      storagePath = `${user.id}/${complaintId}/${uniqueName}`

      const { error: uploadError } = await supabase.storage
        .from('complaint-attachments')
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      const { error: registrationError } = await supabase.rpc(
        'register_complaint_attachment',
        {
          p_complaint_id: complaintId,
          p_file_name: file.name.slice(0, 255),
          p_storage_path: storagePath,
          p_mime_type: file.type,
          p_file_size_bytes: file.size,
        }
      )

      if (registrationError) {
        const { error: cleanupError } = await supabase.storage
          .from('complaint-attachments')
          .remove([storagePath])

        if (cleanupError) {
          console.error('Attachment cleanup error:', cleanupError)
        }

        storagePath = ''
        throw registrationError
      }

      setFile(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      setSuccess(c.successMsg)
      router.refresh()
    } catch (err) {
      console.error('Attachment upload error:', err)

      setError(err instanceof Error ? err.message : c.uploadErr)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      <div>
        <label
          htmlFor="complaint-attachment"
          className="mb-2 block text-sm font-semibold text-[#174B2D]"
        >
          {c.label}
        </label>

        <input
          ref={fileInputRef}
          id="complaint-attachment"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null)
            setError('')
            setSuccess('')
          }}
          disabled={loading}
          className="w-full border border-[#D5DED6] bg-white p-3 text-sm text-[#174B2D] file:me-4 file:border-0 file:bg-[#EDF5EE] file:px-4 file:py-2 file:font-semibold file:text-[#176B3A]"
        />

        <p className="mt-2 text-xs text-[#718075]">{c.hint}</p>

        {file && (
          <p className="mt-2 text-sm text-[#174B2D]">
            {c.selectedFile}: {file.name}
          </p>
        )}
      </div>

      {error && (
        <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !file}
        className="min-h-[44px] bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? c.uploading : c.uploadBtn}
      </button>
    </form>
  )
}
