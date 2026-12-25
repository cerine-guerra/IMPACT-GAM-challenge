'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, ExternalLink, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import {
  DOCUMENT_STATUS_META,
  getExpectedDocumentsForContractType,
  matchUploadedDocumentToExpected,
  type DocumentStatus,
} from '@/lib/gam-data'

export type UploadedPreDeclarationDoc = {
  document_id: string
  document_type: string
  file_name: string
  storage_path?: string
  mime_type: string
  file_size_bytes: number
  status: string
  reviewer_note?: string | null
  reviewed_at?: string | null
  created_at: string
  download_url?: string | null
}

type Props = {
  declarationId: string
  policyNumber: string
  contractType: string | null
  initialDocuments: UploadedPreDeclarationDoc[]
}

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

export default function PreDeclarationDocChecklist({
  declarationId,
  policyNumber,
  contractType,
  initialDocuments,
}: Props) {
  const router = useRouter()
  const { t } = useLanguage()
  const [documents, setDocuments] =
    useState<UploadedPreDeclarationDoc[]>(initialDocuments)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [customType, setCustomType] = useState('')

  const expectedItems = getExpectedDocumentsForContractType(contractType)

  const requiredCount = expectedItems.filter((item) => item.required).length
  const providedRequiredCount = expectedItems.filter(
    (item) =>
      item.required && matchUploadedDocumentToExpected(item, documents) !== null
  ).length

  // Extra uploaded documents not matched to a standard expected item
  const matchedIds = new Set(
    expectedItems
      .map((item) => matchUploadedDocumentToExpected(item, documents)?.document_id)
      .filter(Boolean)
  )
  const extraDocuments = documents.filter(
    (doc) => !matchedIds.has(doc.document_id)
  )

  async function uploadFileForType(
    docTypeLabel: string,
    file: File | null,
    slotKey: string
  ) {
    setError('')
    setSuccess('')

    if (!file) return

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError('Format non autorisé. Utilisez PDF, JPG, PNG ou WEBP.')
      return
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      setError('La taille du fichier ne doit pas dépasser 10 Mo.')
      return
    }

    setUploadingKey(slotKey)
    const supabase = createClient()
    let storagePath = ''

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Votre session a expiré. Veuillez vous reconnecter.')
      }

      const safeFileName =
        file.name
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .slice(-160) || 'document'

      storagePath = `${user.id}/${declarationId}/${crypto.randomUUID()}-${safeFileName}`

      const { error: storageError } = await supabase.storage
        .from('pre-declaration-documents')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })

      if (storageError) {
        throw new Error(storageError.message)
      }

      const { data: documentId, error: regError } = await supabase.rpc(
        'register_pre_declaration_document',
        {
          p_declaration_id: declarationId,
          p_document_type: docTypeLabel.trim().slice(0, 80),
          p_file_name: file.name.slice(0, 255),
          p_storage_path: storagePath,
          p_mime_type: file.type,
          p_file_size_bytes: file.size,
        }
      )

      if (regError || !documentId) {
        // Cleanup orphan file if DB registration fails
        await supabase.storage
          .from('pre-declaration-documents')
          .remove([storagePath])
        throw new Error(
          regError?.message ||
            'Le téléversement n’a pas pu être enregistré. Veuillez réessayer.'
        )
      }

      const { data: signed } = await supabase.storage
        .from('pre-declaration-documents')
        .createSignedUrl(storagePath, 300)

      setDocuments((prev) => [
        {
          document_id: documentId as string,
          document_type: docTypeLabel.trim().slice(0, 80),
          file_name: file.name,
          storage_path: storagePath,
          mime_type: file.type,
          file_size_bytes: file.size,
          status: 'pending',
          reviewer_note: null,
          reviewed_at: null,
          created_at: new Date().toISOString(),
          download_url: signed?.signedUrl || null,
        },
        ...prev,
      ])

      setSuccess(`Pièce « ${docTypeLabel} » déposée avec succès (statut : En attente).`)
      setCustomType('')
      router.refresh()
    } catch (err) {
      console.error('Pre-declaration upload error:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors du dépôt du fichier.'
      )
    } finally {
      setUploadingKey(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            Pièces attendues — {contractType || 'Contrat GAM'} ({policyNumber})
          </h4>
          <p className="mt-1 text-xs text-[#718075]">
            {providedRequiredCount} / {requiredCount} pièce
            {requiredCount > 1 ? 's' : ''} obligatoire
            {requiredCount > 1 ? 's' : ''} déposée
            {providedRequiredCount > 1 ? 's' : ''} · {documents.length} fichier
            {documents.length > 1 ? 's' : ''} au total
          </p>
        </div>

        <span
          className={`border px-2.5 py-1 text-xs font-semibold ${
            providedRequiredCount >= requiredCount
              ? 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
              : 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]'
          }`}
        >
          {providedRequiredCount >= requiredCount
            ? 'Dossier complet (pièces déposées)'
            : 'Pièces manquantes'}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full bg-[#E8EFE7]">
        <div
          className="h-2 bg-[#176B3A] transition-all"
          style={{
            width: `${
              requiredCount > 0
                ? Math.min(100, Math.round((providedRequiredCount / requiredCount) * 100))
                : 0
            }%`,
          }}
        />
      </div>

      <div className="border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-3 py-2 text-xs text-[#65551D]">
        Liste indicative configurable du prototype (en attente de confirmation
        officielle GAM par branche). Formats acceptés : PDF, JPG, PNG, WEBP (10 Mo max).
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-2 text-xs text-[#176B3A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {/* Expected documents checklist */}
      <div className="space-y-3">
        {expectedItems.map((item) => {
          const matched = matchUploadedDocumentToExpected(item, documents)
          const statusKey: DocumentStatus = matched
            ? ((matched.status as DocumentStatus) in DOCUMENT_STATUS_META
                ? (matched.status as DocumentStatus)
                : 'pending')
            : 'missing'
          const meta = DOCUMENT_STATUS_META[statusKey]
          const isUploading = uploadingKey === item.key

          return (
            <div
              key={item.key}
              className="border border-[#E2EAE1] bg-[#FAFBF9] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#174B2D]">
                      {item.label}
                    </p>
                    <span className="border border-[#DCE4DC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#59685E]">
                      {item.required ? 'Obligatoire' : 'Facultatif'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#718075]">
                    {item.description}
                  </p>
                </div>

                <span
                  className={`shrink-0 border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              </div>

              {matched ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBE5] pt-3 text-xs">
                  <div className="min-w-0">
                    <p className="break-all font-medium text-[#26392D]">
                      {matched.file_name}
                    </p>
                    <p className="text-[#89958C]">
                      Déposé le{' '}
                      {new Date(matched.created_at).toLocaleDateString('fr-FR')}{' '}
                      · {(matched.file_size_bytes / 1024).toFixed(0)} Ko
                    </p>
                    {matched.reviewer_note && (
                      <p className="mt-1 font-medium text-[#80691C]">
                        Note GAM : {matched.reviewer_note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {matched.download_url && (
                      <a
                        href={matched.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#176B3A] underline underline-offset-4 hover:text-[#174B2D]"
                      >
                        <span>{t('claims.viewDoc')}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 border border-[#D5DED6] bg-white px-2.5 py-1.5 font-semibold text-[#287044] transition hover:bg-[#EDF5EC]">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isUploading ? '...' : t('claims.replaceDoc')}</span>
                      <input
                        type="file"
                        className="hidden"
                        disabled={uploadingKey !== null}
                        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          uploadFileForType(
                            item.label,
                            e.target.files?.[0] || null,
                            item.key
                          )
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBE5] pt-3">
                  <p className="text-xs text-[#89958C]">{meta.description}</p>
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#174B2D]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isUploading ? '...' : t('claims.uploadDoc')}</span>
                    <input
                      type="file"
                      className="hidden"
                      disabled={uploadingKey !== null}
                      accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        uploadFileForType(
                          item.label,
                          e.target.files?.[0] || null,
                          item.key
                        )
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Extra uploaded documents (e.g. legacy free-text docs) */}
      {extraDocuments.length > 0 && (
        <div className="border-t border-[#E5EBE5] pt-3">
          <p className="mb-2 text-xs font-semibold text-[#59685E]">
            Autres pièces déposées
          </p>
          <div className="space-y-2">
            {extraDocuments.map((doc) => {
              const statusKey: DocumentStatus =
                (doc.status as DocumentStatus) in DOCUMENT_STATUS_META
                  ? (doc.status as DocumentStatus)
                  : 'pending'
              const meta = DOCUMENT_STATUS_META[statusKey]

              return (
                <div
                  key={doc.document_id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[#E5EBE5] bg-white p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#174B2D]">
                      {doc.document_type} — {doc.file_name}
                    </p>
                    <p className="text-[#89958C]">
                      Ajouté le{' '}
                      {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`border px-2 py-0.5 font-semibold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    {doc.download_url && (
                      <a
                        href={doc.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#176B3A] underline"
                      >
                        Consulter ↗
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Optional custom complementary document */}
      <div className="border-t border-[#E5EBE5] pt-3">
        <p className="text-xs font-semibold text-[#435449]">
          Ajouter une autre pièce complémentaire
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customType}
            onChange={(e) => setCustomType(e.target.value)}
            maxLength={80}
            placeholder="Ex. Procès-verbal, devis garage..."
            className="flex-1 border border-[#DCE4DC] bg-white px-3 py-2 text-xs outline-none focus:border-[#176B3A]"
          />
          <label
            className={`inline-flex cursor-pointer items-center justify-center border border-[#176B3A] px-3 py-2 text-xs font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED] ${
              !customType.trim() ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            {uploadingKey === 'custom' ? 'Envoi...' : 'Choisir un fichier'}
            <input
              type="file"
              className="hidden"
              disabled={!customType.trim() || uploadingKey !== null}
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                uploadFileForType(
                  customType.trim(),
                  e.target.files?.[0] || null,
                  'custom'
                )
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </div>
    </div>
  )
}
