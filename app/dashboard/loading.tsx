'use client'

import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const LOADING_LABEL: Record<Locale, string> = {
  fr: 'Chargement de votre espace client...',
  en: 'Loading your customer portal...',
  ar: 'جاري تحميل فضاء الزبون الخاص بك...',
}

export default function DashboardLoading() {
  const { locale } = useLanguage()

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F6F2]">
      <div className="text-center">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[#176B3A] border-t-transparent" />
        <p className="font-medium text-[#174B2D]">{LOADING_LABEL[locale]}</p>
      </div>
    </main>
  )
}
