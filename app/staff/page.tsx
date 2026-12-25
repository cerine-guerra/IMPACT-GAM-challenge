import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { tKey } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type AdminMetrics = {
  users: {
    total: number
    clients_total: number
    clients_verified: number
    prospects: number
    staff: number
  }
  policies: {
    total: number
    linked: number
    active_source: number
    to_renew_source: number
    suspended_source: number
    cancelled_source: number
  }
  data_quality: {
    active_but_expired: number
    vehicle_on_non_auto: number
    missing_vehicle_on_auto: number
    pack_contract_mismatch: number
  }
  complaints: {
    total: number
    open: number
    treated: number
    avg_handling_hours: number
  }
  pre_declarations: {
    total: number
    documents_total: number
    documents_pending: number
    documents_under_review: number
    documents_approved: number
    documents_rejected: number
  }
  claims: {
    total: number
    active: number
    closed: number
  }
  quotes: {
    total: number
    requested: number
    ready: number
    converted: number
  }
}

async function logout() {
  'use server'
  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function StaffDashboardPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const t = (key: string) => tKey(locale, key)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: isStaff, error: roleError } = await supabase.rpc('is_staff')

  if (roleError || !isStaff) {
    redirect('/dashboard')
  }

  const { data: metricsData } = await supabase.rpc('get_admin_dashboard_metrics')
  const metrics = metricsData as AdminMetrics | null

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="border-b border-[#DCE4DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
              GAM
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                GAM Assurance · Administration
              </p>
              <h1 className="text-lg font-bold text-[#174B2D] sm:text-xl">
                {t('staff.title')}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />
            <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#176B3A]">
              {t('staff.authorized')}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="min-h-[36px] border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 sm:text-sm"
              >
                {t('nav.logout')}
              </button>
            </form>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-6 py-10">
        {/* Management Modules */}
        <section>
          <h2 className="text-lg font-bold text-[#174B2D]">
            {t('staff.modules')}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/staff/complaints"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                Ticketing
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">Réclamations</h3>
              <p className="mt-1 text-xs text-[#718075]">
                {metrics?.complaints.open ?? 0} ouvert(s) ·{' '}
                {metrics?.complaints.treated ?? 0} traité(s)
              </p>
              <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                Gérer →
              </span>
            </Link>

            <Link
              href="/staff/pre-declarations"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                Sinistres & Pièces
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                Pré-déclarations & Documents
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {metrics?.pre_declarations.total ?? 0} déclaration(s) ·{' '}
                {metrics?.pre_declarations.documents_pending ?? 0} pièce(s) en attente
              </p>
              <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                Vérifier les pièces →
              </span>
            </Link>

            <Link
              href="/staff/quotes"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                Commercial
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                Demandes de devis
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                {metrics?.quotes.requested ?? 0} demandé(s) ·{' '}
                {metrics?.quotes.ready ?? 0} prêt(s) ·{' '}
                {metrics?.quotes.converted ?? 0} abouti(s)
              </p>
              <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                Traiter →
              </span>
            </Link>

            <a
              href="/api/v1/m1/spec"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-[#DCE4DC] bg-white p-5 transition hover:border-[#176B3A]"
            >
              <p className="text-xs font-bold uppercase text-[#6D963F]">
                Interopérabilité
              </p>
              <h3 className="mt-2 font-bold text-[#174B2D]">
                API Partagée M1 (OpenAPI)
              </h3>
              <p className="mt-1 text-xs text-[#718075]">
                Contrat JSON M2 ↔ M1 / Call Center / CRM + endpoint métriques.
              </p>
              <span className="mt-4 inline-block text-xs font-semibold text-[#176B3A]">
                Voir le contrat JSON ↗
              </span>
            </a>
          </div>
        </section>

        {/* Core Platform KPIs (GAM V1 p.9-10) */}
        {metrics && (
          <section>
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                Indicateurs de pilotage (temps réel)
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
                Activité de l’Espace Client GAM
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Utilisateurs inscrits
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.users.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Clients GAM : <strong>{metrics.users.clients_verified}</strong> ·
                  Prospects : <strong>{metrics.users.prospects}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Tickets Réclamations
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.complaints.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Ouverts : <strong>{metrics.complaints.open}</strong> · Traités :{' '}
                  <strong>{metrics.complaints.treated}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Durée moyenne de traitement
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.complaints.avg_handling_hours} h
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Calculée sur les réclamations résolues / clôturées
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Entonnoir Devis
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.quotes.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Demandés : <strong>{metrics.quotes.requested}</strong> · Prêts :{' '}
                  <strong>{metrics.quotes.ready}</strong> · Aboutis :{' '}
                  <strong>{metrics.quotes.converted}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Contrats GAM importés
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.policies.total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Associés à un compte : <strong>{metrics.policies.linked}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Pré-déclarations & Pièces
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.pre_declarations.total} /{' '}
                  {metrics.pre_declarations.documents_total}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Validées : <strong>{metrics.pre_declarations.documents_approved}</strong> ·
                  En attente : <strong>{metrics.pre_declarations.documents_pending}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  Sinistres suivis
                </p>
                <p className="mt-2 text-3xl font-black text-[#176B3A]">
                  {metrics.claims.active}
                </p>
                <p className="mt-2 text-xs text-[#59685E]">
                  Actifs : <strong>{metrics.claims.active}</strong> · Clôturés :{' '}
                  <strong>{metrics.claims.closed}</strong>
                </p>
              </div>

              <div className="border border-[#DCE4DC] bg-white p-5">
                <p className="text-xs font-semibold uppercase text-[#718075]">
                  PWA & Télémétrie session
                </p>
                <p className="mt-2 text-lg font-bold text-[#174B2D]">
                  Manifeste actif
                </p>
                <p className="mt-2 text-xs text-[#718075]">
                  Durée de connexion et compteur d’installations prêts pour
                  branchement analytique validé par GAM.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Data Quality Report (150 GAM Excel records) */}
        {metrics && (
          <section className="border border-[#DCE4DC] bg-white p-6">
            <div className="border-b border-[#E5EBE5] pb-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                Contrôle qualité de la base GAM (150 contrats)
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
                Anomalies détectées sans altération des données sources
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.active_but_expired}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  Statut source « Actif » mais date expirée
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Corrigé dynamiquement côté client en « Expiré ».
                </p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.vehicle_on_non_auto}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  Données véhicule sur contrat non-Automobile
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Filtrées automatiquement du Carnet d’entretien.
                </p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.missing_vehicle_on_auto}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  Contrats Automobile sans immatriculation
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Signalé pour complétion agence.
                </p>
              </div>

              <div className="border border-amber-200 bg-amber-50 p-4">
                <p className="text-2xl font-black text-amber-800">
                  {metrics.data_quality.pack_contract_mismatch}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-900">
                  Incohérences Pack / Branche
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Ex. Pack Collision / Tous Risques sur Habitation ou Voyage.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* AI Role & M1 Integration Architecture Box */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Rôle défini pour l’IA · Conformité lois 18-07 & 25-11
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#174B2D]">
              Passerelle IA privée & feuille de route Vision (CNN)
            </h2>
            <ul className="mt-4 space-y-2 text-xs leading-6 text-[#59685E]">
              <li>
                <strong>1. Actif aujourd’hui — Assistant GAM :</strong>{' '}
                widget client connecté à <code>/api/assistant</code> avec
                masquage automatique des PII (e-mail, téléphone, numéro de
                police, immatriculation) et réponses sourcées sur les procédures
                GAM (sans décision tarifaire ni juridique autonome).
              </li>
              <li>
                <strong>2. Feuille de route proposée — Analyse visuelle CNN :</strong>{' '}
                classification de gravité sur photos multi-angles lors de la
                pré-déclaration pour prioriser les dossiers sévères auprès des
                experts GAM (soumis à approbation et jeu de données anonymisé GAM).
              </li>
            </ul>
          </div>

          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              API Partagée M2 ↔ M1 / Call Center / CRM
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#174B2D]">
              Endpoints d’interopérabilité prêts
            </h2>
            <ul className="mt-4 space-y-2 text-xs leading-6 text-[#59685E]">
              <li>
                <code>GET /api/v1/m1/spec</code> — Contrat OpenAPI 3.1 complet
                (schémas, sécurité, webhooks pré-déclaration / devis / sync Excel).
              </li>
              <li>
                <code>GET /api/v1/m1/summary</code> — Indicateurs agrégés
                protégés par rôle staff ou en-tête{' '}
                <code>x-gam-integration-key</code>.
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="/api/v1/m1/spec"
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#176B3A] px-3.5 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
              >
                Ouvrir OpenAPI Spec ↗
              </a>
              <a
                href="/api/v1/m1/summary"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
              >
                Tester /api/v1/m1/summary ↗
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
