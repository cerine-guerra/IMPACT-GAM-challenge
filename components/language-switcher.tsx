'use client'

import { Globe } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { SUPPORTED_LOCALES } from '@/lib/translations'

export default function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage()

  return (
    <div
      className="inline-flex items-center border border-[#D5DED6] bg-white"
      role="group"
      aria-label="Language switcher"
    >
      <span className="hidden items-center px-2 text-[#718075] sm:inline-flex">
        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      {SUPPORTED_LOCALES.map((item) => {
        const active = locale === item.code
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLocale(item.code)}
            title={item.native}
            aria-pressed={active}
            className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold transition ${
              active
                ? 'bg-[#176B3A] text-white'
                : 'text-[#435449] hover:bg-[#EDF5EC] hover:text-[#174B2D]'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
