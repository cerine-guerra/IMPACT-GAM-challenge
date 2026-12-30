import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowRight, CalendarCheck2, CheckCircle2, Plus } from 'lucide-react'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, tKey, type Locale } from '@/lib/translations'
import { translateContractType } from '@/lib/gam-data'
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

type PreDeclarationInspection = {
  declaration_id: string
  confirmed_engineer_date: string
  assigned_engineer_name: string | null
  engineer_notes: string | null
  priority_level: string
  scheduled_at: string | null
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
  inspection?: PreDeclarationInspection | null
  documents: UploadedPreDeclarationDoc[]
  documents_error: boolean
}

const UI: Record<
  Locale,
  {
    activeClaimsTitle: (n: number) => string
    activeClaimsHint: string
    loadClaimsErr: string
    retryLater: string
    noActiveClaimsTitle: string
    noActiveClaimsDesc: string
    fileNumber: string
    policyNumber: string
    incidentDate: string
    registration: string
    agency: string
    notProvided: string
    nextStep: string
    noNextStep: string
    statusHistory: (n: number) => string
    viewFullFile: string
    preDeclTag: string
    preDeclTitle: (n: number) => string
    preDeclSub: string
    loadPreDeclErr: string
    noPreDeclTitle: string
    noPreDeclDesc: string
    reference: string
    preDeclBadge: string
    gamPolicy: string
    branch: string
    location: string
    submittedOn: string
    comment: string
    agencyNotif: string
    sentOn: (d: string) => string
    pendingNotif: string
    sixDaysReminder: string
    inspectionTitle: string
    inspectionPriorityBadge: string
    inspectionEngineer: string
    loadDocsErr: string
    footer: string
  }
> = {
  fr: {
    activeClaimsTitle: (n) => `Sinistres en cours (${n})`,
    activeClaimsHint:
      'Les dossiers clôturés sont automatiquement masqués de cette liste active.',
    loadClaimsErr: 'Impossible de charger vos sinistres.',
    retryLater: 'Veuillez réessayer ultérieurement.',
    noActiveClaimsTitle: 'Aucun sinistre en cours',
    noActiveClaimsDesc:
      'Vous n’avez actuellement aucun dossier de sinistre actif associé à vos contrats.',
    fileNumber: 'Numéro de dossier',
    policyNumber: 'Numéro de police',
    incidentDate: 'Date de survenance',
    registration: 'Immatriculation',
    agency: 'Agence',
    notProvided: 'Non renseignée',
    nextStep: 'Prochaine étape',
    noNextStep: 'Aucune information communiquée.',
    statusHistory: (n) => `Historique des statuts (${n})`,
    viewFullFile: 'Consulter le dossier complet',
    preDeclTag: 'Pré-déclarations & Suivi documentaire',
    preDeclTitle: (n) => `Mes pré-déclarations (${n})`,
    preDeclSub:
      'Consultez pour chaque pré-déclaration les pièces attendues, leur statut de vérification et déposez les justificatifs manquants.',
    loadPreDeclErr: 'Impossible de charger vos pré-déclarations.',
    noPreDeclTitle: 'Aucune pré-déclaration enregistrée',
    noPreDeclDesc:
      'Vos prochaines pré-déclarations apparaîtront ici avec le suivi des pièces attendues.',
    reference: 'Référence',
    preDeclBadge: 'Pré-déclaration',
    gamPolicy: 'Police GAM',
    branch: 'Branche',
    location: 'Lieu',
    submittedOn: 'Enregistrée le',
    comment: 'Commentaire',
    agencyNotif: 'Notification agence',
    sentOn: (d) => `Envoyée le ${d}`,
    pendingNotif: 'En attente / non enregistrée',
    sixDaysReminder:
      'Rappel : vous disposez de 6 jours ouvrables pour vous présenter en agence GAM afin d’effectuer la déclaration officielle.',
    inspectionTitle: 'Rendez-vous d’expertise GAM confirmé',
    inspectionPriorityBadge: 'Traitement prioritaire',
    inspectionEngineer: 'Expert assigné',
    loadDocsErr:
      'Impossible de charger les pièces justificatives pour le moment.',
    footer: 'Impact GAM · Espace client sécurisé',
  },
  en: {
    activeClaimsTitle: (n) => `Active claims (${n})`,
    activeClaimsHint:
      'Closed claim files are automatically hidden from this active list.',
    loadClaimsErr: 'Unable to load your claims.',
    retryLater: 'Please try again later.',
    noActiveClaimsTitle: 'No active claims',
    noActiveClaimsDesc:
      'You currently have no active claim files linked to your policies.',
    fileNumber: 'Claim number',
    policyNumber: 'Policy number',
    incidentDate: 'Incident date',
    registration: 'License plate',
    agency: 'Agency',
    notProvided: 'Not provided',
    nextStep: 'Next step',
    noNextStep: 'No information provided yet.',
    statusHistory: (n) => `Status history (${n})`,
    viewFullFile: 'View full claim file',
    preDeclTag: 'Pre-declarations & Document tracking',
    preDeclTitle: (n) => `My pre-declarations (${n})`,
    preDeclSub:
      'Review expected documents and their verification status for each pre-declaration, and upload any missing files.',
    loadPreDeclErr: 'Unable to load your pre-declarations.',
    noPreDeclTitle: 'No pre-declarations recorded',
    noPreDeclDesc:
      'Your upcoming pre-declarations will appear here along with expected document tracking.',
    reference: 'Reference',
    preDeclBadge: 'Pre-declaration',
    gamPolicy: 'GAM Policy',
    branch: 'Line of business',
    location: 'Location',
    submittedOn: 'Submitted on',
    comment: 'Comments',
    agencyNotif: 'Agency notification',
    sentOn: (d) => `Sent on ${d}`,
    pendingNotif: 'Pending / not recorded',
    sixDaysReminder:
      'Reminder: you have 6 working days to visit your GAM agency to complete the official claim declaration.',
    inspectionTitle: 'GAM Engineer Inspection Confirmed',
    inspectionPriorityBadge: 'Priority handling',
    inspectionEngineer: 'Assigned engineer',
    loadDocsErr: 'Unable to load supporting documents at the moment.',
    footer: 'Impact GAM · Secure customer portal',
  },
  ar: {
    activeClaimsTitle: (n) => `الحوادث قيد المعالجة (${n})`,
    activeClaimsHint: 'يتم إخفاء الملفات المغلقة تلقائياً من هذه القائمة النشطة.',
    loadClaimsErr: 'تعذر تحميل ملفات الحوادث الخاصة بك.',
    retryLater: 'يرجى المحاولة لاحقاً.',
    noActiveClaimsTitle: 'لا توجد حوادث جارية',
    noActiveClaimsDesc: 'لا يوجد لديك حالياً أي ملف حادث نشط مرتبط بعقودك.',
    fileNumber: 'رقم الملف',
    policyNumber: 'رقم العقد',
    incidentDate: 'تاريخ وقوع الحادث',
    registration: 'رقم التسجيل',
    agency: 'الوكالة',
    notProvided: 'غير محدد',
    nextStep: 'الخطوة التالية',
    noNextStep: 'لا توجد معلومات متاحة حالياً.',
    statusHistory: (n) => `سجل الحالات (${n})`,
    viewFullFile: 'عرض الملف الكامل',
    preDeclTag: 'التصريحات المسبقة ومتابعة الوثائق',
    preDeclTitle: (n) => `تصريحاتي المسبقة (${n})`,
    preDeclSub:
      'اطّلع لكل تصريح مسبق على الوثائق المطلوبة وحالة التحقق منها، وأرفق الوثائق الناقصة.',
    loadPreDeclErr: 'تعذر تحميل التصريحات المسبقة.',
    noPreDeclTitle: 'لا توجد تصريحات مسبقة مسجلة',
    noPreDeclDesc:
      'ستظهر تصريحاتك المسبقة القادمة هنا مع متابعة حالة الوثائق المطلوبة.',
    reference: 'المرجع',
    preDeclBadge: 'تصريح مسبق',
    gamPolicy: 'عقد GAM',
    branch: 'الفرع',
    location: 'المكان',
    submittedOn: 'تاريخ التسجيل',
    comment: 'ملاحظات',
    agencyNotif: 'إشعار الوكالة',
    sentOn: (d) => `أُرسل بتاريخ ${d}`,
    pendingNotif: 'قيد الانتظار / غير مسجل',
    sixDaysReminder:
      'تذكير: لديك مهلة 6 أيام عمل للتوجه إلى وكالة GAM لإتمام التصريح الرسمي بالحادث.',
    inspectionTitle: 'تم تأكيد موعد خبير السيارات لدى GAM',
    inspectionPriorityBadge: 'معالجة ذات أولوية',
    inspectionEngineer: 'الخبير المكلف',
    loadDocsErr: 'تعذر تحميل الوثائق المرفقة في الوقت الحالي.',
    footer: 'Impact GAM · فضاء الزبائن المؤمّن',
  },
}

export default async function ClaimsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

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

  const { data, error } = await supabase.rpc('get_my_claims')
  if (error) {
    console.error('Claims retrieval error:', error.message)
  }
  const claims = (data || []) as Claim[]

  const { data: preDeclarationData, error: preDeclarationError } =
    await supabase.rpc('get_my_pre_declarations')

  if (preDeclarationError) {
    console.error(
      'Pre-declarations retrieval error:',
      preDeclarationError.message
    )
  }

  const { data: inspectionData } = await supabase.rpc(
    'get_my_pre_declaration_inspections'
  )
  const inspectionByDecl = new Map<string, PreDeclarationInspection>(
    ((inspectionData || []) as PreDeclarationInspection[]).map((row) => [
      row.declaration_id,
      row,
    ])
  )

  const rawPreDeclarations = (preDeclarationData || []) as Omit<
    PreDeclaration,
    'documents' | 'documents_error' | 'inspection'
  >[]

  const preDeclarations: PreDeclaration[] = await Promise.all(
    rawPreDeclarations.map(async (declaration) => {
      const inspection =
        inspectionByDecl.get(declaration.declaration_id) || null
      const { data: documentData, error: documentError } = await supabase.rpc(
        'get_my_pre_declaration_documents',
        { p_declaration_id: declaration.declaration_id }
      )

      if (documentError) {
        console.error(
          `Document retrieval error for declaration ${declaration.declaration_id}:`,
          documentError.message
        )
        return {
          ...declaration,
          inspection,
          documents: [],
          documents_error: true,
        }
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

      return { ...declaration, inspection, documents, documents_error: false }
    })
  )

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="claims" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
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
              {ui.activeClaimsTitle(claims.length)}
            </h2>
            <p className="mt-1 text-xs text-[#718075]">{ui.activeClaimsHint}</p>
          </div>

          {error ? (
            <div className="mt-5 border border-red-200 bg-white p-7">
              <h3 className="font-bold text-red-700">{ui.loadClaimsErr}</h3>
              <p className="mt-2 text-sm text-[#718075]">{ui.retryLater}</p>
            </div>
          ) : claims.length === 0 ? (
            <div className="mt-5 border border-[#DCE4DC] bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#174B2D]">
                {ui.noActiveClaimsTitle}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#718075]">
                {ui.noActiveClaimsDesc}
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
                        {ui.fileNumber}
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
                      <span className="text-[#718075]">{ui.policyNumber}</span>
                      <span className="font-medium">{claim.policy_number}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">{ui.incidentDate}</span>
                      <span className="font-medium">
                        {claim.incident_date
                          ? new Date(
                              `${claim.incident_date}T00:00:00`
                            ).toLocaleDateString(dateLocale)
                          : ui.notProvided}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">{ui.registration}</span>
                      <span className="font-medium">
                        {claim.vehicle_registration || ui.notProvided}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#718075]">{ui.agency}</span>
                      <span className="font-medium">
                        {claim.agency_name || ui.notProvided}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                      {ui.nextStep}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-[#26392D]">
                      {claim.next_step || ui.noNextStep}
                    </p>
                  </div>

                  {claim.status_history && claim.status_history.length > 0 && (
                    <div className="mt-5 border-t border-[#E5EBE5] pt-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                        {ui.statusHistory(claim.status_history.length)}
                      </p>
                      <div className="space-y-3">
                        {claim.status_history.slice(0, 3).map((entry, idx) => (
                          <div
                            key={`${claim.claim_id}-h-${idx}`}
                            className="relative border-s-2 border-[#DCE8D9] ps-4"
                          >
                            <span className="absolute -start-[5px] top-1 h-2 w-2 rounded-full bg-[#6E9E3E]" />
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#174B2D]">
                                {entry.status}
                              </span>
                              <span className="text-[#89958C]">
                                {new Date(entry.recorded_at).toLocaleDateString(
                                  dateLocale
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
                      className="inline-flex w-full items-center justify-center gap-1.5 border border-[#176B3A] px-4 py-2.5 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
                    >
                      <span>{ui.viewFullFile}</span>
                      <ArrowRight
                        className="h-4 w-4 rtl:rotate-180"
                        aria-hidden="true"
                      />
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
              {ui.preDeclTag}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
              {ui.preDeclTitle(preDeclarations.length)}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {ui.preDeclSub}
            </p>
          </div>

          {preDeclarationError ? (
            <div className="mt-6 border border-red-200 bg-white p-6">
              <p className="text-sm text-red-700">{ui.loadPreDeclErr}</p>
            </div>
          ) : preDeclarations.length === 0 ? (
            <div className="mt-6 border border-[#DCE4DC] bg-white px-6 py-10 text-center">
              <h3 className="font-bold text-[#174B2D]">{ui.noPreDeclTitle}</h3>
              <p className="mt-2 text-sm text-[#718075]">{ui.noPreDeclDesc}</p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {preDeclarations.map((declaration) => (
                <article
                  key={declaration.declaration_id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#89958C]">
                            {ui.reference}
                          </p>
                          <h3 className="mt-1 break-all text-sm font-bold text-[#174B2D]">
                            {declaration.declaration_id}
                          </h3>
                        </div>

                        <span className="border border-[#E8DCA8] bg-[#FBF7E8] px-2.5 py-1 text-xs font-semibold text-[#80691C]">
                          {ui.preDeclBadge}
                        </span>
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-[#E5EBE5] pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{ui.gamPolicy}</span>
                          <span className="font-semibold text-[#174B2D]">
                            {declaration.policy_number}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{ui.branch}</span>
                          <span className="font-medium">
                            {declaration.contract_type
                              ? translateContractType(
                                  declaration.contract_type,
                                  locale
                                )
                              : ui.notProvided}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">
                            {ui.incidentDate}
                          </span>
                          <span className="font-medium">
                            {new Date(
                              `${declaration.incident_date}T00:00:00`
                            ).toLocaleDateString(dateLocale)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{ui.location}</span>
                          <span className="text-end font-medium">
                            {declaration.incident_location}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">{ui.agency}</span>
                          <span className="text-end font-medium">
                            {declaration.agency_name || ui.notProvided}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#718075]">
                            {ui.submittedOn}
                          </span>
                          <span className="font-medium">
                            {new Date(
                              declaration.submitted_at
                            ).toLocaleDateString(dateLocale)}
                          </span>
                        </div>
                      </div>

                      {declaration.comments && (
                        <div className="mt-4 border-t border-[#E5EBE5] pt-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                            {ui.comment}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-[#526258]">
                            {declaration.comments}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 border-t border-[#E5EBE5] pt-3 text-xs text-[#718075]">
                        {ui.agencyNotif}:{' '}
                        <span className="font-semibold text-[#26392D]">
                          {declaration.agency_email_sent_at
                            ? ui.sentOn(
                                new Date(
                                  declaration.agency_email_sent_at
                                ).toLocaleDateString(dateLocale)
                              )
                            : ui.pendingNotif}
                        </span>
                      </div>

                      {declaration.inspection && (
                        <div className="mt-4 border border-[#BBD8BF] bg-[#EFF7ED] p-3.5 text-xs text-[#174B2D]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 font-bold">
                              <CalendarCheck2
                                className="h-4 w-4 text-[#176B3A]"
                                aria-hidden="true"
                              />
                              <span>{ui.inspectionTitle}</span>
                            </p>
                            {declaration.inspection.priority_level ===
                              'urgent' && (
                              <span className="border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                                {ui.inspectionPriorityBadge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-[#176B3A]">
                            {new Date(
                              `${declaration.inspection.confirmed_engineer_date}T00:00:00`
                            ).toLocaleDateString(dateLocale)}
                          </p>
                          {declaration.inspection.assigned_engineer_name && (
                            <p className="mt-1 text-xs text-[#26392D]">
                              {ui.inspectionEngineer}:{' '}
                              <span className="font-semibold">
                                {declaration.inspection.assigned_engineer_name}
                              </span>
                            </p>
                          )}
                          {declaration.inspection.engineer_notes && (
                            <p className="mt-1 text-xs text-[#526258]">
                              {declaration.inspection.engineer_notes}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-4 border-s-4 border-red-500 bg-red-50 p-3 text-xs text-red-800">
                        {ui.sixDaysReminder}
                      </div>
                    </div>

                    <div className="border-t border-[#E5EBE5] pt-5 lg:border-s lg:border-t-0 lg:ps-6 lg:pt-0">
                      {declaration.documents_error ? (
                        <p className="text-sm text-red-700">{ui.loadDocsErr}</p>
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

        <p className="mt-10 text-center text-xs text-[#89958C]">{ui.footer}</p>
      </div>
    </main>
  )
}
