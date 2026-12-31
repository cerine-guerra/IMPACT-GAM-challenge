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

  // Batch all signed URLs in a single Storage request instead of N+1 per-document calls
  const allPaths = rawDeclarations.flatMap((decl) =>
    (decl.documents || []).map((doc) => doc.storage_path).filter(Boolean)
  )
  const signedMap = new Map<string, string>()
  if (allPaths.length > 0) {
    const { data: signedBatch } = await supabase.storage
      .from('pre-declaration-documents')
      .createSignedUrls(allPaths, 300)
    for (const item of signedBatch || []) {
      if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl)
    }
  }

  const declarations = rawDeclarations.map((decl) => ({
    ...decl,
    documents: (decl.documents || []).map((doc) => ({
      ...doc,
      download_url: signedMap.get(doc.storage_path) || null,
    })),
  }))

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex h-[60px] max-w-[1680px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="truncate text-lg font-bold leading-tight text-[#174B2D] sm:text-xl">
              {ui.title}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#176B3A] hover:underline sm:text-sm"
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

      <ClaimsTriageList declarations={declarations} />
    </main>
  )
}
