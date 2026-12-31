import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type PortalRolePayload = {
  role: string
  request_status?: string
  requested_role?: string
  full_name?: string
  department?: string
  review_note?: string | null
}

const UI: Record<
  Locale,
  {
    tag: string
    pendingTitle: string
    pendingBody: (role: string) => string
    rejectedTitle: string
    rejectedBody: string
    revokedTitle: string
    revokedBody: string
    departmentLabel: string
    noteLabel: string
    refreshBtn: string
    logoutBtn: string
  }
> = {
  fr: {
    tag: 'GAM Assurance · Autorisation Interne',
    pendingTitle: 'Demande en attente d’autorisation administrateur',
    pendingBody: (r) =>
      `Votre compte pour le rôle ${r.toUpperCase()} est bien enregistré, mais l’accès interne reste verrouillé jusqu’à validation explicite par un administrateur GAM.`,
    rejectedTitle: 'Demande d’accès refusée',
    rejectedBody:
      'Votre demande d’accès interne n’a pas été approuvée par l’administration GAM.',
    revokedTitle: 'Accès interne révoqué',
    revokedBody:
      'Vos privilèges internes ont été désactivés par un administrateur GAM.',
    departmentLabel: 'Direction / Agence',
    noteLabel: 'Note de l’administrateur',
    refreshBtn: 'Vérifier mon autorisation',
    logoutBtn: 'Se déconnecter',
  },
  en: {
    tag: 'GAM Assurance · Internal Authorization',
    pendingTitle: 'Awaiting Administrator Authorization',
    pendingBody: (r) =>
      `Your ${r.toUpperCase()} account request is recorded, and internal privileges remain locked until an active GAM Administrator approves your account.`,
    rejectedTitle: 'Access Request Rejected',
    rejectedBody:
      'Your internal access request was not approved by GAM Administration.',
    revokedTitle: 'Internal Access Revoked',
    revokedBody:
      'Your internal privileges have been revoked by a GAM Administrator.',
    departmentLabel: 'Department / Agency',
    noteLabel: 'Administrator note',
    refreshBtn: 'Check authorization status',
    logoutBtn: 'Sign out',
  },
  ar: {
    tag: 'GAM للتأمين · الاعتماد الداخلي',
    pendingTitle: 'بانتظار موافقة مدير النظام',
    pendingBody: (r) =>
      `تم تسجيل طلبك لدور ${r.toUpperCase()}، وتبقى الصلاحيات الداخلية مغلقة حتى يوافق مدير نشط في GAM على حسابك.`,
    rejectedTitle: 'تم رفض طلب الصلاحية',
    rejectedBody: 'لم تتم الموافقة على طلب الوصول الداخلي من طرف إدارة GAM.',
    revokedTitle: 'تم إلغاء الصلاحية الداخلية',
    revokedBody: 'تم إلغاء صلاحياتك الداخلية من طرف مدير GAM.',
    departmentLabel: 'المديرية / الوكالة',
    noteLabel: 'ملاحظة المدير',
    refreshBtn: 'تحديث حالة الطلب',
    logoutBtn: 'تسجيل الخروج',
  },
}

export default async function PendingApprovalPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data } = await supabase.rpc('get_my_portal_role')
  const info = (data || { role: 'client' }) as PortalRolePayload

  if (info.role === 'admin') redirect('/admin')
  if (info.role === 'staff') redirect('/staff')
  if (info.role === 'client' || info.role === 'prospect') redirect('/dashboard')

  async function logout() {
    'use server'
    const serverSupabase = await createClient()
    await serverSupabase.auth.signOut()
    redirect('/login')
  }

  const isRejected = info.request_status === 'rejected'
  const isRevoked = info.request_status === 'revoked'

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#176B3A] text-xs font-black text-white">
              GAM
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              {ui.tag}
            </p>
          </div>
          <LanguageSwitcher />
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <section className="border border-[#DCE4DC] bg-white p-8 text-center shadow-xs">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center border ${
              isRejected || isRevoked
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-[#CFE0D2] bg-[#EFF7ED] text-[#176B3A]'
            }`}
          >
            {isRejected || isRevoked ? (
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            ) : (
              <Clock className="h-7 w-7" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-4 text-xl font-bold text-[#174B2D]">
            {isRejected
              ? ui.rejectedTitle
              : isRevoked
                ? ui.revokedTitle
                : ui.pendingTitle}
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#526258]">
            {isRejected
              ? ui.rejectedBody
              : isRevoked
                ? ui.revokedBody
                : ui.pendingBody(info.requested_role || 'staff')}
          </p>

          {(info.full_name || info.department) && (
            <div className="mt-5 border border-[#E5EBE5] bg-[#FAFBF9] p-4 text-start text-xs text-[#26392D]">
              <p className="font-bold text-[#174B2D]">
                {info.full_name} · {user.email}
              </p>
              {info.department && (
                <p className="mt-1 text-[#617266]">
                  {ui.departmentLabel}: {info.department}
                </p>
              )}
              {info.review_note && (
                <p className="mt-2 border-t border-[#E5EBE5] pt-2 text-[#526258]">
                  <strong>{ui.noteLabel}:</strong> {info.review_note}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/pending-approval"
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#176B3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{ui.refreshBtn}</span>
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="min-h-[42px] border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
              >
                {ui.logoutBtn}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
