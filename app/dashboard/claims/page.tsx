
/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'

export const instant = false

type Claim = {
  claim_id: string
  claim_number: string
  policy_number: string
  incident_date: string | null
  vehicle_registration: string | null
  agency_name: string | null
  status: string
  next_step: string | null
  created_at: string
  status_history: {
    status: string
    next_step: string | null
    public_note: string | null
    recorded_at: string
  }[]
}

type PreDeclarationDocument = {
  document_id: string
  document_type: string
  file_name: string
  storage_path: string
  mime_type: string
  file_size_bytes: number
  status: string
  created_at: string
  download_url: string | null
}

type PreDeclaration = {
  declaration_id: string
  policy_number: string
  incident_date: string
  incident_location: string
  comments: string | null
  submitted_at: string
  agency_name: string | null
  agency_email_sent_at: string | null
  documents: PreDeclarationDocument[]
  documents_error: boolean
}

export default async function ClaimsPage() {
  await io()

  const supabase = await createClient()

  // 1. Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Verify client profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('requested_account_type, client_verified_at')
    .eq('id', user.id)
    .maybeSingle()

  if (
    profileError ||
    !profile ||
    profile.requested_account_type !== 'client' ||
    !profile.client_verified_at
  ) {
    redirect('/dashboard')
  }

  // 3. Verify legal acknowledgement
  const { data: acknowledgement } = await supabase
    .from('terms_acceptances')
    .select('id')
    .eq('user_id', user.id)
    .eq('document_type', 'legal_reference_acknowledgement')
    .eq('consent_given', true)
    .limit(1)

  if (!acknowledgement || acknowledgement.length === 0) {
    redirect('/register?status=incomplete')
  }

  // 4. Retrieve authenticated user's claims
  const { data, error } = await supabase.rpc('get_my_claims')

  if (error) {
    console.error('Claims retrieval error:', error.message)
  }

  const claims = (data || []) as Claim[]

  // 5. Retrieve authenticated user's pre-declarations
  const {
    data: preDeclarationData,
    error: preDeclarationError,
  } = await supabase.rpc('get_my_pre_declarations')

  if (preDeclarationError) {
    console.error(
      'Pre-declarations retrieval error:',
      preDeclarationError.message
    )
  }

  const rawPreDeclarations = (preDeclarationData || []) as Omit<
    PreDeclaration,
    'documents' | 'documents_error'
  >[]

  // 6. Retrieve documents belonging to each authenticated user's declaration
  const preDeclarations: PreDeclaration[] = await Promise.all(
    rawPreDeclarations.map(async (declaration) => {
      const {
        data: documentData,
        error: documentError,
      } = await supabase.rpc('get_my_pre_declaration_documents', {
        p_declaration_id: declaration.declaration_id,
      })

      if (documentError) {
        console.error(
          `Document retrieval error for declaration ${declaration.declaration_id}:`,
          documentError.message
        )

        return {
          ...declaration,
          documents: [],
          documents_error: true,
        }
      }

      const typedDocuments = (documentData || []) as {
        document_id: string
        document_type: string
        file_name: string
        storage_path: string
        mime_type: string
        file_size_bytes: number
        status: string
        created_at: string
      }[]

      const documents: PreDeclarationDocument[] = await Promise.all(
        typedDocuments.map(async (document) => {
          const {
            data: signedUrlData,
            error: signedUrlError,
          } = await supabase.storage
            .from('pre-declaration-documents')
            .createSignedUrl(document.storage_path, 300)

          if (signedUrlError) {
            console.error(
              `Signed URL error for document ${document.document_id}:`,
              signedUrlError.message
            )
          }

          return {
            ...document,
            download_url: signedUrlData?.signedUrl || null,
          }
        })
      )

      return {
        ...declaration,
        documents,
        documents_error: false,
      }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      {/* Header */}
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
              GAM
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">Espace personnel</p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="border border-[#D5DED6] px-4 py-2 text-sm font-semibold text-[#287044] transition hover:bg-[#F4F6F2]"
          >
            Retour au tableau de bord
          </Link>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Page introduction */}
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            Suivi et accompagnement
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
            Mes sinistres
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#718075]">
            Consultez l'état de vos dossiers et suivez les différentes
            étapes de leur traitement.
          </p>

          <div className="mt-6">
            <Link
              href="/dashboard/claims/new"
              className="inline-flex items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
            >
              + Effectuer une pré-déclaration
            </Link>
          </div>
        </section>

        {/* Claims section */}
        {error ? (
          <section className="mt-8 border border-red-200 bg-white p-7">
            <h2 className="font-bold text-red-700">
              Impossible de charger vos sinistres.
            </h2>

            <p className="mt-2 text-sm text-[#718075]">
              Veuillez réessayer ultérieurement.
            </p>
          </section>
        ) : claims.length === 0 ? (
          <section className="mt-8 border border-[#DCE4DC] bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#EFF7ED] text-2xl text-[#176B3A]">
              ✓
            </div>

            <h2 className="mt-5 text-lg font-bold text-[#174B2D]">
              Aucun sinistre en cours
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718075]">
              Vous n'avez actuellement aucun dossier de sinistre actif
              associé à vos contrats.
            </p>
          </section>
        ) : (
          <section className="mt-8 grid gap-5 md:grid-cols-2">
            {claims.map((claim) => (
              <article
                key={claim.claim_id}
                className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
              >
                {/* Claim heading */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                      Numéro de dossier
                    </p>

                    <Link
                      href={`/dashboard/claims/${claim.claim_id}`}
                      className="mt-1 inline-block text-lg font-bold text-[#174B2D] underline decoration-transparent underline-offset-4 transition hover:text-[#287044] hover:decoration-[#287044]"
                    >
                      {claim.claim_number}
                    </Link>
                  </div>

                  <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-2 py-1 text-xs font-semibold text-[#28613B]">
                    {claim.status}
                  </span>
                </div>

                {/* Claim information */}
                <div className="mt-5 space-y-3 border-t border-[#E5EBE5] pt-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#718075]">
                      Numéro de police
                    </span>
                    <span className="text-right font-medium">
                      {claim.policy_number}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#718075]">
                      Date du sinistre
                    </span>
                    <span className="font-medium">
                      {claim.incident_date || 'Non renseignée'}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#718075]">
                      Immatriculation
                    </span>
                    <span className="font-medium">
                      {claim.vehicle_registration || 'Non renseignée'}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#718075]">Agence</span>
                    <span className="text-right font-medium">
                      {claim.agency_name || 'Non renseignée'}
                    </span>
                  </div>
                </div>

                {/* Next step */}
                <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                    Prochaine étape
                  </p>

                  <p className="mt-2 text-sm leading-6 text-[#26392D]">
                    {claim.next_step || 'Aucune information communiquée.'}
                  </p>
                </div>

                {/* Claim detail navigation */}
                <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                  <Link
                    href={`/dashboard/claims/${claim.claim_id}`}
                    className="inline-flex w-full items-center justify-center border border-[#176B3A] px-4 py-3 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
                  >
                    Consulter le dossier →
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Pre-declarations section */}
        <section className="mt-14">
          <div className="border-b border-[#DCE4DC] pb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              Déclarations et accompagnement
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
              Mes pré-déclarations
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              Retrouvez les informations relatives aux incidents que vous avez
              pré-déclarés.
            </p>
          </div>

          {preDeclarationError ? (
            <div className="mt-6 border border-red-200 bg-white p-6">
              <p className="text-sm text-red-700">
                Impossible de charger vos pré-déclarations.
              </p>
            </div>
          ) : preDeclarations.length === 0 ? (
            <div className="mt-6 border border-[#DCE4DC] bg-white px-6 py-10 text-center">
              <h3 className="font-bold text-[#174B2D]">
                Aucune pré-déclaration enregistrée
              </h3>

              <p className="mt-2 text-sm text-[#718075]">
                Vos prochaines pré-déclarations apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {preDeclarations.map((declaration) => (
                <article
                  key={declaration.declaration_id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  {/* Declaration heading */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                        Référence
                      </p>

                      <h3 className="mt-1 break-all text-sm font-bold text-[#174B2D]">
                        {declaration.declaration_id}
                      </h3>
                    </div>

                    <span className="border border-[#E8DCA8] bg-[#FBF7E8] px-2 py-1 text-xs font-semibold text-[#80691C]">
                      Pré-déclaration
                    </span>
                  </div>

                  {/* Declaration information */}
                  <div className="mt-5 space-y-3 border-t border-[#E5EBE5] pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">
                        Numéro de police
                      </span>

                      <span className="font-medium">
                        {declaration.policy_number}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">
                        Date de l'incident
                      </span>

                      <span className="font-medium">
                        {new Date(
                          `${declaration.incident_date}T00:00:00`
                        ).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Lieu</span>

                      <span className="text-right font-medium">
                        {declaration.incident_location}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">
                        Date d'enregistrement
                      </span>

                      <span className="text-right font-medium">
                        {new Date(
                          declaration.submitted_at
                        ).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Agence</span>

                      <span className="text-right font-medium">
                        {declaration.agency_name || 'Non renseignée'}
                      </span>
                    </div>
                  </div>

                  {/* Comments */}
                  {declaration.comments && (
                    <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                        Commentaire
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#526258]">
                        {declaration.comments}
                      </p>
                    </div>
                  )}

                  {/* Agency notification */}
                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <p className="text-xs font-semibold text-[#718075]">
                      Notification à l'agence
                    </p>

                    <p className="mt-1 text-sm text-[#526258]">
                      {declaration.agency_email_sent_at
                        ? `Envoi enregistré le ${new Date(
                            declaration.agency_email_sent_at
                          ).toLocaleDateString('fr-FR')}`
                        : "Aucun envoi à l’agence enregistré pour le moment."}
                    </p>
                  </div>

                  {/* Uploaded supporting documents */}
                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                        Documents justificatifs
                      </h4>

                      <span className="text-xs text-[#89958C]">
                        {declaration.documents.length}{' '}
                        {declaration.documents.length > 1
                          ? 'document(s)'
                          : 'document'}
                      </span>
                    </div>

                    {declaration.documents_error ? (
                      <p className="mt-3 text-sm text-red-700">
                        Impossible de charger les documents pour le moment.
                        Veuillez actualiser la page.
                      </p>
                    ) : declaration.documents.length === 0 ? (
                      <p className="mt-3 text-sm text-[#89958C]">
                        Aucun document téléversé pour cette pré-déclaration.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {declaration.documents.map((document) => (
                          <div
                            key={document.document_id}
                            className="border border-[#E5EBE5] bg-[#F8FAF7] p-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-[#26392D]">
                                  {document.file_name}
                                </p>

                                <p className="mt-1 text-xs text-[#718075]">
                                  Catégorie : {document.document_type}
                                </p>

                                <p className="mt-1 text-xs text-[#89958C]">
                                  Ajouté le{' '}
                                  {new Date(
                                    document.created_at
                                  ).toLocaleDateString('fr-FR')}
                                </p>
                              </div>

                              <span className="shrink-0 border border-[#E8DCA8] bg-[#FBF7E8] px-2 py-1 text-xs font-semibold text-[#80691C]">
                                {document.status === 'pending'
                                  ? 'En attente'
                                  : document.status}
                              </span>
                            </div>

                            {document.download_url ? (
                              <a
                                href={document.download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#287044] underline underline-offset-4 transition hover:text-[#174B2D]"
                              >
                                Consulter le document
                                <span aria-hidden="true">↗</span>
                              </a>
                            ) : (
                              <p className="mt-3 text-xs text-[#89958C]">
                                Lien temporaire indisponible. Actualisez la page
                                pour réessayer.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="mt-3 text-xs leading-5 text-[#89958C]">
                      Les documents affichés correspondent aux fichiers
                      téléversés pour cette pré-déclaration. Les catégories et
                      statuts présentés ne constituent pas une liste officielle
                      de GAM.
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <p className="mt-10 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
