
/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'

type Policy = {
  policy_number: string
  agency_name: string | null
  start_date: string | null
  expiry_date: string | null
  contract_type: string | null
  vehicle_registration: string | null
}

type DocumentRecord = {
  document_id: string
  document_type: string
  file_name: string
  mime_type: string
  file_size_bytes: number
  status: string
  created_at: string
}

type Props = {
  fullName: string
  policies: Policy[]
}

const MAX_FILE_SIZE = 10 * 1024 * 1024

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

export default function PreDeclarationForm({
  fullName,
  policies,
}: Props) {
  const [policyNumber, setPolicyNumber] = useState(
    policies[0]?.policy_number || ''
  )
  const [incidentDate, setIncidentDate] = useState('')
  const [incidentLocation, setIncidentLocation] = useState('')
  const [comments, setComments] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  const [notificationStatus, setNotificationStatus] = useState<
    'sending' | 'sent' | 'failed' | null
  >(null)

  // Document upload state
  const [documentType, setDocumentType] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [documents, setDocuments] = useState<DocumentRecord[]>([])

  const selectedPolicy = policies.find(
    (policy) => policy.policy_number === policyNumber
  )

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const minimumDate = selectedPolicy?.start_date || '1900-01-01'

  const maximumDate = selectedPolicy?.expiry_date
    ? selectedPolicy.expiry_date < todayString
      ? selectedPolicy.expiry_date
      : todayString
    : todayString

  const isDateRangeValid = minimumDate <= maximumDate

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!incidentDate) {
      setError('Veuillez renseigner la date de l’incident.')
      return
    }

    if (
      !isDateRangeValid ||
      incidentDate < minimumDate ||
      incidentDate > maximumDate
    ) {
      setError(
        'La date doit être comprise entre la date de début du contrat et sa date de fin, sans dépasser aujourd’hui.'
      )
      return
    }

    setLoading(true)

    const supabase = createClient()

    // 1. Save the pre-declaration in Supabase
    const { data, error: submissionError } = await supabase.rpc(
      'submit_pre_declaration',
      {
        p_policy_number: policyNumber,
        p_incident_date: incidentDate,
        p_incident_location: incidentLocation,
        p_comments: comments || null,
      }
    )

    if (submissionError || !data) {
      setLoading(false)
      setError(
        submissionError?.message ||
          'Une erreur est survenue lors de votre demande.'
      )
      return
    }

    // 2. Display the saved declaration reference
    const declarationId = data as string
    setReference(declarationId)
    setNotificationStatus('sending')

    // 3. Automatically request the email notification
    try {
      const response = await fetch('/api/pre-declarations/notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          declarationId,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success === true) {
        setNotificationStatus('sent')
      } else {
        console.error('Notification error:', result)
        setNotificationStatus('failed')
      }
    } catch (notificationError) {
      console.error('Notification request failed:', notificationError)
      setNotificationStatus('failed')
    }

    // The declaration remains saved regardless of email outcome
    setLoading(false)
  }

  async function handleDocumentUpload() {
    setUploadError('')

    if (!reference) {
      setUploadError('Référence de pré-déclaration introuvable.')
      return
    }

    if (!documentType.trim()) {
      setUploadError('Veuillez renseigner le type de document.')
      return
    }

    if (!selectedFile) {
      setUploadError('Veuillez sélectionner un fichier.')
      return
    }

    if (!ALLOWED_MIME_TYPES.includes(selectedFile.type)) {
      setUploadError(
        'Format non autorisé. Utilisez un fichier PDF, JPG, PNG ou WEBP.'
      )
      return
    }

    if (selectedFile.size <= 0 || selectedFile.size > MAX_FILE_SIZE) {
      setUploadError('La taille du fichier ne doit pas dépasser 10 Mo.')
      return
    }

    setUploading(true)

    const supabase = createClient()

    try {
      // 1. Verify the authenticated user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Votre session a expiré. Veuillez vous reconnecter.')
      }

      // 2. Create a safe, unique storage path
      const safeFileName =
        selectedFile.name
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .slice(-180) || 'document'

      const storagePath = [
        user.id,
        reference,
        `${crypto.randomUUID()}-${safeFileName}`,
      ].join('/')

      // 3. Upload the actual file to private Storage
      const { error: storageError } = await supabase.storage
        .from('pre-declaration-documents')
        .upload(storagePath, selectedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: selectedFile.type,
        })

      if (storageError) {
        throw new Error(storageError.message)
      }

      // 4. Register metadata through the secure RPC
      const { data: documentId, error: registrationError } =
        await supabase.rpc('register_pre_declaration_document', {
          p_declaration_id: reference,
          p_document_type: documentType.trim(),
          p_file_name: selectedFile.name,
          p_storage_path: storagePath,
          p_mime_type: selectedFile.type,
          p_file_size_bytes: selectedFile.size,
        })

      if (registrationError || !documentId) {
        console.error('Document registration failed:', registrationError)
        throw new Error(
          registrationError?.message ||
            'Le fichier a été téléversé, mais son enregistrement a échoué. Contactez le support.'
        )
      }

      // 5. Display the confirmed document
      setDocuments((previous) => [
        {
          document_id: documentId as string,
          document_type: documentType.trim(),
          file_name: selectedFile.name,
          mime_type: selectedFile.type,
          file_size_bytes: selectedFile.size,
          status: 'pending',
          created_at: new Date().toISOString(),
        },
        ...previous,
      ])

      setDocumentType('')
      setSelectedFile(null)

      const fileInput = document.getElementById(
        'pre-declaration-file'
      ) as HTMLInputElement | null

      if (fileInput) {
        fileInput.value = ''
      }
    } catch (uploadException) {
      console.error('Document upload error:', uploadException)

      setUploadError(
        uploadException instanceof Error
          ? uploadException.message
          : 'Une erreur est survenue lors du téléversement.'
      )
    } finally {
      setUploading(false)
    }
  }

  if (reference) {
    return (
      <section className="mt-8 space-y-6 border border-[#DCE4DC] bg-white p-7">
        <div className="flex h-12 w-12 items-center justify-center bg-[#EFF7ED] text-2xl text-[#176B3A]">
          ✓
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#174B2D]">
            Pré-déclaration enregistrée
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#718075]">
            Votre pré-déclaration a bien été enregistrée.
          </p>
        </div>

        <div className="border border-[#DCE4DC] bg-[#F4F6F2] p-4">
          <p className="text-xs font-semibold uppercase text-[#718075]">
            Référence de votre demande
          </p>
          <p className="mt-2 break-all font-bold text-[#174B2D]">
            {reference}
          </p>
        </div>

        {/* Email notification status */}
        <div className="border border-[#DCE4DC] bg-white p-4">
          <p className="text-sm font-semibold text-[#174B2D]">
            Notification par e-mail
          </p>

          {notificationStatus === 'sending' && (
            <p className="mt-2 text-sm text-[#718075]">
              Envoi de la notification en cours...
            </p>
          )}

          {notificationStatus === 'sent' && (
            <p className="mt-2 text-sm text-[#176B3A]">
              ✓ Notification envoyée avec succès.
            </p>
          )}

          {notificationStatus === 'failed' && (
            <p className="mt-2 text-sm text-red-700">
              Votre pré-déclaration est enregistrée, mais la notification
              par e-mail n'a pas pu être envoyée. Votre demande reste
              bien sauvegardée.
            </p>
          )}
        </div>

        {/* Supporting documents */}
        <div className="border border-[#DCE4DC] p-5">
          <h3 className="text-lg font-bold text-[#174B2D]">
            Documents justificatifs
          </h3>

          <p className="mt-2 text-sm leading-6 text-[#718075]">
            Vous pouvez joindre plusieurs documents à votre
            pré-déclaration. Cette liste est proposée à titre
            démonstratif et ne constitue pas une liste officielle
            de documents exigés par GAM.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="document-type"
                className="mb-2 block text-sm font-semibold text-[#435449]"
              >
                Type de document
              </label>

              <input
                id="document-type"
                type="text"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                maxLength={80}
                placeholder="Ex. Photos du véhicule, constat..."
                className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
              />
            </div>

            <div>
              <label
                htmlFor="pre-declaration-file"
                className="mb-2 block text-sm font-semibold text-[#435449]"
              >
                Sélectionner un fichier
              </label>

              <input
                id="pre-declaration-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
                className="w-full border border-[#DCE4DC] bg-white px-3 py-3 text-sm file:mr-3 file:border-0 file:bg-[#EFF7ED] file:px-3 file:py-2 file:font-semibold file:text-[#176B3A]"
              />

              <p className="mt-2 text-xs text-[#89958C]">
                PDF, JPG, PNG ou WEBP — 10 Mo maximum par fichier.
              </p>

              {selectedFile && (
                <p className="mt-2 break-all text-sm text-[#435449]">
                  Fichier sélectionné : {selectedFile.name}
                </p>
              )}
            </div>

            {uploadError && (
              <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {uploadError}
              </div>
            )}

            <button
              type="button"
              onClick={handleDocumentUpload}
              disabled={uploading}
              className="w-full bg-[#176B3A] px-5 py-3 font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading
                ? 'Téléversement en cours...'
                : 'Ajouter ce document'}
            </button>
          </div>

          {/* Uploaded document list */}
          <div className="mt-7 border-t border-[#E5EBE5] pt-5">
            <h4 className="font-semibold text-[#174B2D]">
              Documents ajoutés ({documents.length})
            </h4>

            {documents.length === 0 ? (
              <p className="mt-3 text-sm text-[#89958C]">
                Aucun document ajouté pour le moment.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {documents.map((document) => (
                  <div
                    key={document.document_id}
                    className="flex flex-col justify-between gap-3 border border-[#DCE4DC] bg-[#F9FAF8] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#174B2D]">
                        {document.document_type}
                      </p>

                      <p className="mt-1 break-all text-xs text-[#718075]">
                        {document.file_name}
                      </p>

                      <p className="mt-1 text-xs text-[#89958C]">
                        {(document.file_size_bytes / (1024 * 1024)).toFixed(2)} Mo
                      </p>
                    </div>

                    <span className="inline-flex w-fit items-center border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                      En attente
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-l-4 border-red-500 bg-red-50 p-4">
          <p className="font-bold text-red-800">
            Important : démarche obligatoire
          </p>
          <p className="mt-2 text-sm leading-6 text-red-800">
            Vous devez vous présenter à l'agence GAM la plus proche
            dans un délai de six jours ouvrables afin de procéder
            à la déclaration officielle de votre sinistre.
          </p>
        </div>

        <p className="text-sm text-[#718075]">
          Cette pré-déclaration ne constitue pas une déclaration
          officielle de sinistre.
        </p>
      </section>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 space-y-6 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8"
    >
      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          Informations de l'assuré
        </h2>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            Nom et prénom
          </label>

          <input
            value={fullName}
            readOnly
            className="w-full border border-[#DCE4DC] bg-[#F4F6F2] px-4 py-3 text-sm text-[#718075]"
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          Contrat concerné
        </h2>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#435449]">
            Numéro de police
          </label>

          <select
            value={policyNumber}
            onChange={(e) => setPolicyNumber(e.target.value)}
            required
            className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
          >
            {policies.map((policy) => (
              <option
                key={policy.policy_number}
                value={policy.policy_number}
              >
                {policy.policy_number}
              </option>
            ))}
          </select>
        </div>

        {selectedPolicy && (
          <div className="mt-3 space-y-1 text-sm text-[#718075]">
            <p>
              Agence : {selectedPolicy.agency_name || 'Non renseignée'}
            </p>
            <p>
              Immatriculation :{' '}
              {selectedPolicy.vehicle_registration || 'Non renseignée'}
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#174B2D]">
          Informations sur l'incident
        </h2>

        <div className="mt-4 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              Date de l'incident
            </label>

            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              min={minimumDate}
              max={maximumDate}
              required
              disabled={!isDateRangeValid}
              className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A] disabled:bg-[#F4F6F2]"
            />

            {!isDateRangeValid && (
              <p className="mt-2 text-sm text-red-600">
                Les dates de validité de ce contrat ne permettent pas
                de sélectionner une date d'incident.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              Lieu de l'incident
            </label>

            <input
              type="text"
              value={incidentLocation}
              onChange={(e) => setIncidentLocation(e.target.value)}
              maxLength={500}
              required
              placeholder="Indiquez la ville, l'adresse ou le lieu..."
              className="w-full border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#435449]">
              Commentaires complémentaires
            </label>

            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              maxLength={5000}
              rows={5}
              placeholder="Décrivez brièvement les circonstances de l'incident..."
              className="w-full resize-y border border-[#DCE4DC] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>
      </section>

      <div className="border-l-4 border-amber-500 bg-amber-50 p-4">
        <p className="font-bold text-amber-900">
          Important : démarche obligatoire
        </p>

        <p className="mt-2 text-sm leading-6 text-amber-800">
          Après l'envoi de votre pré-déclaration, vous devez vous
          présenter à l'agence GAM la plus proche dans un délai de
          six jours ouvrables afin de procéder à la déclaration
          officielle de votre sinistre.
        </p>

        <p className="mt-2 text-xs text-amber-800">
          La pré-déclaration ne remplace pas la déclaration officielle.
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Une erreur est survenue : {error}
        </div>
      )}

      <div className="border-t border-[#E5EBE5] pt-5">
        <p className="mb-4 text-xs leading-5 text-[#89958C]">
          En soumettant ce formulaire, vous transmettez une
          pré-déclaration. Celle-ci ne remplace pas la déclaration
          officielle auprès d'une agence GAM.
        </p>

        <button
          type="submit"
          disabled={loading || !policyNumber}
          className="w-full bg-[#176B3A] px-5 py-3 font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Envoi en cours...' : 'Envoyer ma pré-déclaration'}
        </button>
      </div>
    </form>
  )
}
