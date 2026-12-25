import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DOCUMENT_STATUS_META, type DocumentStatus } from '@/lib/gam-data'
import LanguageSwitcher from '@/components/language-switcher'
import DocReviewControls from './doc-review-controls'

export const instant = false

type StaffPreDeclaration = {
  declaration_id: string
  customer_name: string
  policy_number: string
  contract_type: string | null
  incident_date: string
  incident_location: string
  comments: string | null
  agency_name: string | null
  submitted_at: string
  documents: {
    document_id: string
    document_type: string
    file_name: string
    storage_path: string
    mime_type: string
    file_size_bytes: number
    status: string
    reviewer_note: string | null
    created_at: string
    download_url?: string | null
  }[]
}

export default async function StaffPreDeclarationsPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) redirect('/dashboard')

  const { data } = await supabase.rpc('get_staff_pre_declarations')
  const rawDeclarations = (data || []) as StaffPreDeclaration[]

  const declarations = await Promise.all(
    rawDeclarations.map(async (decl) => ({
      ...decl,
      documents: await Promise.all(
        (decl.documents || []).map(async (doc) => {
          const { data: signed } = await supabase.storage
            .from('pre-declaration-documents')
            .createSignedUrl(doc.storage_path, 300)
          return { ...doc, download_url: signed?.signedUrl || null }
        })
      ),
    }))
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              GAM Assurance · Personnel
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              Pré-déclarations & Validation des pièces
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="text-sm font-semibold text-[#176B3A] hover:underline"
            >
              ← Tableau de bord staff
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {declarations.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            Aucune pré-déclaration enregistrée.
          </div>
        ) : (
          declarations.map((decl) => (
            <article
              key={decl.declaration_id}
              className="border border-[#DCE4DC] bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
                <div>
                  <p className="text-xs font-bold uppercase text-[#6D963F]">
                    {decl.policy_number} · {decl.contract_type || 'Branche N/A'}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-[#174B2D]">
                    {decl.customer_name || 'Client'} — {decl.incident_location}
                  </h2>
                  <p className="mt-1 text-xs text-[#718075]">
                    Incident du {decl.incident_date} · Agence :{' '}
                    {decl.agency_name || 'Non renseignée'} · Réf :{' '}
                    {decl.declaration_id}
                  </p>
                </div>
                <span className="border border-[#E8DCA8] bg-[#FBF7E8] px-3 py-1 text-xs font-semibold text-[#80691C]">
                  {decl.documents.length} pièce(s)
                </span>
              </div>

              {decl.documents.length === 0 ? (
                <p className="mt-4 text-xs text-[#89958C]">
                  Aucune pièce déposée par le client pour le moment.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {decl.documents.map((doc) => {
                    const st = (doc.status as DocumentStatus) in DOCUMENT_STATUS_META
                      ? (doc.status as DocumentStatus)
                      : 'pending'
                    const meta = DOCUMENT_STATUS_META[st]
                    return (
                      <div
                        key={doc.document_id}
                        className="border border-[#E5EBE5] bg-[#FAFBF9] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[#174B2D]">
                              {doc.document_type} — {doc.file_name}
                            </p>
                            <p className="text-xs text-[#718075]">
                              {(doc.file_size_bytes / 1024).toFixed(0)} Ko ·{' '}
                              {doc.mime_type}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {doc.download_url && (
                              <a
                                href={doc.download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#176B3A] underline"
                              >
                                Ouvrir ↗
                              </a>
                            )}
                          </div>
                        </div>
                        <DocReviewControls
                          documentId={doc.document_id}
                          currentStatus={doc.status}
                          currentNote={doc.reviewer_note}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </main>
  )
}
