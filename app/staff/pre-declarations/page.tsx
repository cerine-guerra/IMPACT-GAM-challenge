import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'
import ClaimsTriageList, {
  type StaffClaimPreDeclaration,
} from './claims-triage-list'

export const instant = false

const UI: Record<
  Locale,
  {
    staffTag: string
    title: string
    backStaff: string
  }
> = {
  fr: {
    staffTag: 'GAM Assurance · Personnel',
    title: 'Sinistres',
    backStaff: 'Tableau de bord staff',
  },
  en: {
    staffTag: 'GAM Assurance · Staff',
    title: 'Claims',
    backStaff: 'Staff dashboard',
  },
  ar: {
    staffTag: 'GAM للتأمين · الموظفون',
    title: 'الحوادث',
    backStaff: 'لوحة تحكم الموظفين',
  },
}

export default async function StaffPreDeclarationsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) redirect('/dashboard')

  const { data } = await supabase.rpc('get_staff_pre_declarations')
  const rawDeclarations = (data || []) as StaffClaimPreDeclaration[]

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
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
            >
              <ArrowLeft
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
              <span>{ui.backStaff}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8">
        <ClaimsTriageList declarations={declarations} />
      </div>
    </main>
  )
}
