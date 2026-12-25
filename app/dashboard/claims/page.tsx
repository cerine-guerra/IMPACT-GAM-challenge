/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { CheckCircle2, Plus } from 'lucide-react'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'
import PreDeclarationDocChecklist, {
  type UploadedPreDeclarationDoc,
} from '@/components/pre-declaration-doc-checklist'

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

type PreDeclaration = {
  declaration_id: string
  policy_id: string
  policy_number: string
  contract_type: string | null
  incident_date: string
  incident_location: string
  comments: string | null
  submitted_at: string
  agency_name: string | null
  agency_email_sent_at: string | null
  documents: UploadedPreDeclarationDoc[]
  documents_error: boolean
}

export default async function ClaimsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)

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

  // 4. Retrieve authenticated user's active claims
  const { data, error } = await supabase.rpc('get_my_claims')
  if (error) {
    console.error('Claims retrieval error:', error.message)
  }
  const claims = (data || []) as Claim[]

  // 5. Retrieve authenticated user's pre-declarations
  const { data: preDeclarationData, error: preDeclarationError } =
    await supabase.rpc('get_my_pre_declarations')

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

  // 6. Retrieve documents + signed URLs for each pre-declaration
  const preDeclarations: PreDeclaration[] = await Promise.all(
    rawPreDeclarations.map(async (declaration) => {
      const { data: documentData, error: documentError } = await supabase.rpc(
        'get_my_pre_declaration_documents',
        { p_declaration_id: declaration.declaration_id }
      )

      if (documentError) {
        console.error(
          `Document retrieval error for declaration ${declaration.declaration_id}:`,
          documentError.message
        )
        return { ...declaration, documents: [], documents_error: true }
      }

      const typedDocuments = (documentData || []) as UploadedPreDeclarationDoc[]

      const documents: UploadedPreDeclarationDoc[] = await Promise.all(
        typedDocuments.map(async (document) => {
          const { data: signedUrlData } = await supabase.storage
            .from('pre-declaration-documents')
            .createSignedUrl(document.storage_path || '', 300)

          return {
            ...document,
            download_url: signedUrlData?.signedUrl || null,
          }
        })
      )

      return { ...declaration, documents, documents_error: false }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="claims" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Page introduction */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {t('claims.tag')}
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
              {t('claims.title')}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {t('claims.sub')}
            </p>
          </div>

          <Link
            href="/dashboard/claims/new"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t('claims.newBtn')}</span>
          </Link>
        </section>

        {/* Active claims section */}
        <section className="mt-8">
          <div className="border-b border-[#DCE4DC] pb-3">
            <h2 className="text-xl font-bold text-[#174B2D]">
              Sinistres en cours ({claims.length})
            </h2>
            <p className="mt-1 text-xs text-[#718075]">
              Les dossiers clôturés sont automatiquement masqués de cette liste active.
            </p>
          </div>

          {error ? (
            <div className="mt-5 border border-red-200 bg-white p-7">
              <h3 className="font-bold text-red-700">
                Impossible de charger vos sinistres.
              </h3>
              <p className="mt-2 text-sm text-[#718075]">
                Veuillez réessayer ultérieurement.
              </p>
            </div>
          ) : claims.length === 0 ? (
            <div className="mt-5 border border-[#DCE4DC] bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#174B2D]">
                Aucun sinistre en cours
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#718075]">
                Vous n'avez actuellement aucun dossier de sinistre actif associé
                à vos contrats.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {claims.map((claim) => (
                <article
                  key={claim.claim_id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                        Numéro de dossier
                      </p>
                      <Link
                        href={`/dashboard/claims/${claim.claim_id}`}
                        className="mt-1 inline-block text-lg font-bold text-[#174B2D] hover:text-[#287044] hover:underline"
                      >
                        {claim.claim_number}
                      </Link>
                    </div>

                    <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-2.5 py-1 text-xs font-semibold text-[#28613B]">
                      {claim.status}
                    </span>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-[#E5EBE5] pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Numéro de police</span>
                      <span className="font-medium">{claim.policy_number}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Date de survenance</span>
                      <span className="font-medium">
                        {claim.incident_date || 'Non renseignée'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Immatriculation</span>
                      <span className="font-medium">
                        {claim.vehicle_registration || 'Non renseignée'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">Agence</span>
                      <span className="font-medium">
                        {claim.agency_name || 'Non renseignée'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                      Prochaine étape
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-[#26392D]">
                      {claim.next_step || 'Aucune information communiquée.'}
                    </p>
                  </div>

                  {/* Inline compact timeline preview */}
                  {claim.status_history && claim.status_history.length > 0 && (
                    <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                        Historique des statuts ({claim.status_history.length})
                      </p>
                      <div className="space-y-3">
                        {claim.status_history.slice(0, 3).map((entry, idx) => (
                          <div
                            key={`${claim.claim_id}-h-${idx}`}
                            className="relative border-l-2 border-[#DCE8D9] pl-4"
                          >
                            <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-[#6E9E3E]" />
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#174B2D]">
                                {entry.status}
                              </span>
                              <span className="text-[#89958C]">
                                {new Date(entry.recorded_at).toLocaleDateString(
                                  'fr-FR'
                                )}
                              </span>
                            </div>
                            {entry.public_note && (
                              <p className="mt-1 text-xs text-[#718075]">
                                {entry.public_note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <Link
                      href={`/dashboard/claims/${claim.claim_id}`}
                      className="inline-flex w-full items-center justify-center border border-[#176B3A] px-4 py-2.5 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
                    >
                      Consulter le dossier complet →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Pre-declarations & Expected Documents Section */}
        <section className="mt-14">
          <div className="border-b border-[#DCE4DC] pb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              Pré-déclarations & Suivi documentaire
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
              Mes pré-déclarations ({preDeclarations.length})
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#718075]">
              Consultez pour chaque pré-déclaration les pièces attendues, leur
              statut de vérification et déposez les justificatifs manquants.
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
                Vos prochaines pré-déclarations apparaîtront ici avec le suivi
                des pièces attendues.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {preDeclarations.map((declaration) => (
                <article
                  key={declaration.declaration_id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                    {/* Left: Declaration metadata */}
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                            Référence
                          </p>
                          <h3 className="mt-1 break-all text-sm font-bold text-[#174B2D]">
                            {declaration.declaration_id}
                          </h3>
                        </div>

                        <span className="border border-[#E8DCA8] bg-[#FBF7E8] px-2.5 py-1 text-xs font-semibold text-[#80691C]">
                          Pré-déclaration
                        </span>
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-[#E5EBE5] pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">Police GAM</span>
                          <span className="font-semibold text-[#174B2D]">
                            {declaration.policy_number}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">Branche</span>
                          <span className="font-medium">
                            {declaration.contract_type || 'Non renseignée'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">Date incident</span>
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
                          <span className="text-[#718075]">Agence</span>
                          <span className="text-right font-medium">
                            {declaration.agency_name || 'Non renseignée'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">Enregistrée le</span>
                          <span className="font-medium">
                            {new Date(
                              declaration.submitted_at
                            ).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                      </div>

                      {declaration.comments && (
                        <div className="mt-4 border-t border-[#E5EBE5] pt-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                            Commentaire
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-[#526258]">
                            {declaration.comments}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 border-t border-[#E5EBE5] pt-3 text-xs text-[#718075]">
                        Notification agence :{' '}
                        <span className="font-semibold text-[#26392D]">
                          {declaration.agency_email_sent_at
                            ? `Envoyée le ${new Date(
                                declaration.agency_email_sent_at
                              ).toLocaleDateString('fr-FR')}`
                            : 'En attente / non enregistrée'}
                        </span>
                      </div>

                      <div className="mt-4 border-l-4 border-red-500 bg-red-50 p-3 text-xs text-red-800">
                        Rappel : vous disposez de 6 jours ouvrables pour vous
                        présenter en agence GAM afin d'effectuer la déclaration
                        officielle.
                      </div>
                    </div>

                    {/* Right: Expected documents checklist + status + upload */}
                    <div className="border-t border-[#E5EBE5] pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      {declaration.documents_error ? (
                        <p className="text-sm text-red-700">
                          Impossible de charger les pièces justificatives pour
                          le moment.
                        </p>
                      ) : (
                        <PreDeclarationDocChecklist
                          declarationId={declaration.declaration_id}
                          policyNumber={declaration.policy_number}
                          contractType={declaration.contract_type}
                          initialDocuments={declaration.documents}
                        />
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-xs text-[#89958C]">
          Impact GAM · Espace client sécurisé
        </p>
      </div>
    </main>
  )
}
