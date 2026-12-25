
'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const MAX_FILE_SIZE = 10 * 1024 * 1024

const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp']

export default function AttachmentUpload({
  complaintId,
}: {
  complaintId: string
}) {
  const router = useRouter()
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
      setError('Veuillez sélectionner un fichier.')
      return
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || ''

    if (
      !ALLOWED_TYPES.includes(file.type) ||
      !ALLOWED_EXTENSIONS.includes(extension)
    ) {
      setError('Format non autorisé. Utilisez PDF, JPG, PNG ou WEBP.')
      return
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      setError('Le fichier doit avoir une taille inférieure à 10 Mo.')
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
        throw new Error('Votre session a expiré. Veuillez vous reconnecter.')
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
        // Remove the uploaded object if its database registration fails.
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

      setSuccess('Votre pièce jointe a été ajoutée avec succès.')
      router.refresh()
    } catch (err) {
      console.error('Attachment upload error:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de téléverser ce fichier. Veuillez réessayer.'
      )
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
          Sélectionner un document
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
          className="w-full border border-[#D5DED6] bg-white p-3 text-sm text-[#174B2D] file:mr-4 file:border-0 file:bg-[#EDF5EE] file:px-4 file:py-2 file:font-semibold file:text-[#176B3A]"
        />

        <p className="mt-2 text-xs text-[#718075]">
          Formats acceptés : PDF, JPG, PNG, WEBP. Taille maximale : 10 Mo.
        </p>

        {file && (
          <p className="mt-2 text-sm text-[#174B2D]">
            Fichier sélectionné : {file.name}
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
        className="bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Téléversement en cours...' : 'Ajouter la pièce jointe'}
      </button>
    </form>
  )
}
