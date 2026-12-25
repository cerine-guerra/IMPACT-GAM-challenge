'use client'

import Link from 'next/link'
import { WifiOff, RefreshCw } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

const COPY: Record<
  Locale,
  {
    tag: string
    title: string
    body: string
    retry: string
    home: string
  }
> = {
  fr: {
    tag: 'Connexion interrompue',
    title: 'Vous êtes actuellement hors ligne',
    body: 'Vérifiez votre connexion internet pour accéder à vos contrats, sinistres et démarches Impact GAM. Vos brouillons de pré-déclaration saisis sur cet appareil restent enregistrés localement.',
    retry: 'Réessayer',
    home: 'Retour à l’accueil',
  },
  en: {
    tag: 'Connection interrupted',
    title: 'You are currently offline',
    body: 'Please check your internet connection to access your Impact GAM policies, claims, and requests. Any pre-declaration drafts saved on this device remain preserved locally.',
    retry: 'Try again',
    home: 'Back to home',
  },
  ar: {
    tag: 'انقطع الاتصال بالإنترنت',
    title: 'أنت غير متصل حالياً',
    body: 'يرجى التحقق من اتصالك بالإنترنت للوصول إلى عقودك وحوادثك وطلباتك في Impact GAM. تبقى مسودات التصريح المسبق المحفوظة على هذا الجهاز آمنة محلياً.',
    retry: 'إعادة المحاولة',
    home: 'العودة إلى الرئيسية',
  },
}

export default function OfflinePage() {
  const { locale } = useLanguage()
  const c = COPY[locale]

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F6F2] px-5 py-12 text-[#17251C]">
      <div className="w-full max-w-md border border-[#DCE4DC] bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
          {c.tag}
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#174B2D]">{c.title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#59685E]">{c.body}</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#176B3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{c.retry}</span>
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center border border-[#D5DED6] bg-white px-5 py-2.5 text-sm font-semibold text-[#174B2D] transition hover:bg-[#F4F6F2]"
          >
            {c.home}
          </Link>
        </div>
      </div>
    </main>
  )
}
