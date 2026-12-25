'use client'

import { useLanguage } from '@/lib/i18n'
import { tKey, type Locale } from '@/lib/translations'

export default function PageIntro({
  initialLocale,
  tagKey,
  titleKey,
  subKey,
}: {
  initialLocale: Locale
  tagKey: string
  titleKey: string
  subKey: string
}) {
  const { locale, hydrated } = useLanguage()
  const activeLocale = hydrated ? locale : initialLocale

  return (
    <section className="mb-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
        {tKey(activeLocale, tagKey)}
      </p>
      <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
        {tKey(activeLocale, titleKey)}
      </h1>
      <p className="mt-2 text-sm text-[#718075]">{tKey(activeLocale, subKey)}</p>
    </section>
  )
}
