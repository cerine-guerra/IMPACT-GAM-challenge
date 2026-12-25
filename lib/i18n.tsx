'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import { normalizeLocale, tKey, type Locale } from './translations'

type LanguageContextValue = {
  locale: Locale
  dir: 'ltr' | 'rtl'
  setLocale: (next: Locale) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'fr',
  dir: 'ltr',
  setLocale: () => {},
  t: (key) => tKey('fr', key),
})

const DOC_TITLES: Record<Locale, string> = {
  fr: 'Impact GAM | Espace Client',
  en: 'Impact GAM | Customer Portal',
  ar: 'Impact GAM | فضاء الزبون',
}

export function LanguageProvider({
  initialLocale = 'fr',
  children,
}: {
  initialLocale?: Locale
  children: ReactNode
}) {
  const router = useRouter()
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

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
    document.documentElement.lang = resolved
    document.documentElement.dir = resolved === 'ar' ? 'rtl' : 'ltr'
    document.title = DOC_TITLES[resolved]
  }, [initialLocale])

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next)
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
