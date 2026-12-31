import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { Briefcase, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'
import AdminConsoleClient, { type AdminOverviewData } from './admin-console-client'

export const instant = false

const UI: Record<
  Locale,
  {
    tag: string
    title: string
    staffWorkspace: string
    logout: string
  }
> = {
  fr: {
    tag: 'GAM Assurance · Gouvernance & Administration',
    title: 'Console Administrateur',
    staffWorkspace: 'Espace opérationnel staff',
    logout: 'Déconnexion',
  },
  en: {
    tag: 'GAM Assurance · Governance & Administration',
    title: 'Administrator Console',
    staffWorkspace: 'Staff Workspace',
    logout: 'Sign out',
  },
  ar: {
    tag: 'GAM للتأمين · الحوكمة والإدارة',
    title: 'لوحة تحكم المدير',
    staffWorkspace: 'مساحة الموظفين',
    logout: 'تسجيل الخروج',
  },
}

export default async function AdminPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) {
    const { data: isStaff } = await supabase.rpc('is_staff')
    redirect(isStaff ? '/staff' : '/dashboard')
  }

  const { data: overviewData } = await supabase.rpc('admin_get_overview')
  const overview = overviewData as AdminOverviewData | null

  async function logout() {
    'use server'
    const serverSupabase = await createClient()
    await serverSupabase.auth.signOut()
    redirect('/login')
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#174B2D] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D963F]">
                {ui.tag}
              </p>
              <h1 className="text-lg font-bold leading-tight text-[#174B2D] sm:text-xl">
                {ui.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#176B3A] bg-[#EFF7ED] px-3 py-1.5 text-xs font-semibold text-[#176B3A] transition hover:bg-[#176B3A] hover:text-white"
            >
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ui.staffWorkspace}</span>
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="min-h-[36px] border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
              >
                {ui.logout}
              </button>
            </form>
          </div>
        </div>
        <div className="h-1 bg-[#174B2D]" />
      </header>

      <div className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8">
        {overview && (
          <AdminConsoleClient overview={overview} currentAdminId={user.id} />
        )}
      </div>
    </main>
  )
}
