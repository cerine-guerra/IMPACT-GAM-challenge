import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'
import ComplaintsTableClient, {
  type StaffComplaintItem,
} from './complaints-table-client'

export const instant = false

const UI: Record<
  Locale,
  {
    title: string
    backStaff: string
    allTitle: string
    allSub: string
    loadErr: string
  }
> = {
  fr: {
    title: 'Gestion des réclamations',
    backStaff: 'Retour à l’espace personnel',
    allTitle: 'Toutes les réclamations',
    allSub:
      'Recherchez, filtrez, prenez en charge et suivez les réclamations des clients GAM.',
    loadErr: 'Impossible de charger les réclamations. Veuillez réessayer.',
  },
  en: {
    title: 'Complaints management',
    backStaff: 'Back to staff portal',
    allTitle: 'All complaints',
    allSub: 'Search, filter, assign, and follow up on GAM customer complaints.',
    loadErr: 'Unable to load complaints. Please try again.',
  },
  ar: {
    title: 'تسيير الشكاوى',
    backStaff: 'العودة إلى بوابة الموظفين',
    allTitle: 'جميع الشكاوى',
    allSub: 'ابحث وصفّ وتكفّل وتابع شكاوى زبائن GAM.',
    loadErr: 'تعذر تحميل الشكاوى. يرجى المحاولة مجدداً.',
  },
}

export default async function StaffComplaintsPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]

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

  const { data, error } = await supabase.rpc('get_staff_complaints')

  if (error) {
    console.error('Staff complaints error:', error.message)
  }

  const complaints = (data || []) as StaffComplaintItem[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-sm font-semibold text-[#176B3A]">GAM Assurance</p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#176B3A] hover:underline"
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

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#174B2D]">{ui.allTitle}</h2>
          <p className="mt-1 text-sm text-[#718075]">{ui.allSub}</p>
        </div>

        {error ? (
          <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {ui.loadErr}
          </div>
        ) : (
          <ComplaintsTableClient
            initialComplaints={complaints}
            currentStaffId={user.id}
          />
        )}
      </div>
    </main>
  )
}
