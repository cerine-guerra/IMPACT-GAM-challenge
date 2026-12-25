'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { normalizeLocale, tKey, type Locale } from './translations'

type LanguageContextValue = {
  locale: Locale
  hydrated: boolean
  dir: 'ltr' | 'rtl'
  setLocale: (next: Locale) => void
  t: (key: string) => string
}

const DOC_TITLES: Record<Locale, string> = {
  fr: 'Impact GAM | Espace Client',
  en: 'Impact GAM | Customer Portal',
  ar: 'Impact GAM | فضاء الزبون',
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'fr',
  hydrated: false,
  dir: 'ltr',
  setLocale: () => {},
  t: (key) => tKey('fr', key),
})

export function LanguageProvider({
  initialLocale = 'fr',
  children,
}: {
  initialLocale?: Locale
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const saved =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('impact-gam-lang')
        : null
    const cookieMatch =
      typeof document !== 'undefined'
        ? document.cookie.match(/(?:^|;\s*)impact-gam-lang=([^;]+)/)
        : null
    const resolved = normalizeLocale(cookieMatch?.[1] || saved || initialLocale)
    setLocaleState(resolved)
    setHydrated(true)
    document.documentElement.lang = resolved
    document.documentElement.dir = resolved === 'ar' ? 'rtl' : 'ltr'
    document.title = DOC_TITLES[resolved]
  }, [initialLocale])

  // Keep lang, dir, and document.title in sync across App Router page transitions and RSC refreshes
  useEffect(() => {
    if (!hydrated || typeof document === 'undefined') return
    const targetTitle = DOC_TITLES[locale]
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    if (document.title !== targetTitle) {
      document.title = targetTitle
    }
    const titleEl = document.querySelector('title')
    if (!titleEl) return
    const observer = new MutationObserver(() => {
      if (document.title !== targetTitle) {
        document.title = targetTitle
      }
    })
    observer.observe(titleEl, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [locale, pathname, hydrated])

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next)
      setHydrated(true)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('impact-gam-lang', next)
      }
      if (typeof document !== 'undefined') {
        document.cookie = `impact-gam-lang=${next}; path=/; max-age=31536000; samesite=lax`
        document.documentElement.lang = next
        document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr'
        document.title = DOC_TITLES[next]
      }
      router.refresh()
    },
    [router]
  )

  const t = useCallback((key: string) => tKey(locale, key), [locale])

  return (
    <LanguageContext.Provider
      value={{
        locale,
        hydrated,
        dir: locale === 'ar' ? 'rtl' : 'ltr',
        setLocale,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
