'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2, ShieldCheck, FileText, Headphones } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import LanguageSwitcher from '@/components/language-switcher'

export default function Home() {
  const { t } = useLanguage()

  const services = [
    {
      number: '01',
      icon: ShieldCheck,
      title: t('home.s1Title'),
      description: t('home.s1Desc'),
    },
    {
      number: '02',
      icon: FileText,
      title: t('home.s2Title'),
      description: t('home.s2Desc'),
    },
    {
      number: '03',
      icon: Headphones,
      title: t('home.s3Title'),
      description: t('home.s3Desc'),
    },
  ]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E1E8E0] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8 sm:py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#176B3A] text-xs font-black tracking-tight text-white sm:h-11 sm:w-11 sm:text-sm">
              GAM
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">{t('brand.subtitle')}</p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
            <LanguageSwitcher />

            <Link
              href="/login"
              className="px-2.5 py-2 text-xs font-semibold text-[#287044] transition hover:text-[#174B2D] sm:px-3 sm:text-sm"
            >
              {t('nav.login')}
            </Link>

            <Link
              href="/register"
              className="bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#10552D] sm:px-4 sm:py-2.5 sm:text-sm"
            >
              {t('nav.register')}
            </Link>
          </nav>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            {t('home.badge')}
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl lg:text-6xl">
            {t('home.title1')}
            <span className="block text-[#6E9E3E]">{t('home.title2')}</span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-[#59685E] sm:text-lg sm:leading-8">
            {t('home.subtitle')}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#176B3A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D]"
            >
              <span>{t('home.ctaCreate')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>

            <Link
              href="/login"
              className="inline-flex min-h-[48px] items-center justify-center border border-[#C9D7CA] bg-white px-7 py-3.5 text-sm font-semibold text-[#287044] transition hover:bg-[#EDF5EC]"
            >
              {t('home.ctaLogin')}
            </Link>
          </div>

          <p className="mt-5 text-xs text-[#89958C]">{t('home.note')}</p>
        </div>

        {/* Welcome visual panel */}
        <div className="relative">
          <div className="absolute -end-3 -top-3 hidden h-24 w-24 border-e-4 border-t-4 border-[#E7C85B] sm:block" />

          <div className="relative border border-[#DCE4DC] bg-white p-6 shadow-[0_8px_30px_rgba(23,75,45,0.06)] sm:p-10">
            <div className="flex items-center justify-between border-b border-[#E5EBE5] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                  IMPACT GAM
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
                  {t('home.panelTitle')}
                </h2>
              </div>

              <div className="flex h-12 w-12 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
                GAM
              </div>
            </div>

            <div className="space-y-4 py-6">
              <div className="border border-[#E1E9DF] bg-[#F6F9F4] p-4">
                <p className="text-xs font-medium text-[#718075]">
                  {t('home.centralized')}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#174B2D]">
                  {t('home.centralizedDesc')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-[#E1E9DF] p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center bg-[#EDF5EC] text-[#287044]">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    {t('home.contracts')}
                  </p>
                  <p className="mt-1 text-xs text-[#89958C]">
                    {t('home.contractsSub')}
                  </p>
                </div>

                <div className="border border-[#E1E9DF] p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center bg-[#FBF7E7] text-[#9A7A21]">
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    {t('home.services')}
                  </p>
                  <p className="mt-1 text-xs text-[#89958C]">
                    {t('home.servicesSub')}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
              <p className="text-sm font-medium text-[#65551D]">
                {t('brand.slogan')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="border-y border-[#E1E8E0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {t('home.sectionTag')}
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#174B2D] sm:text-3xl">
              {t('home.sectionTitle')}
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#718075]">
              {t('home.sectionDesc')}
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon
              return (
                <article
                  key={service.number}
                  className="border border-[#DCE4DC] bg-[#FAFBF9] p-6 transition hover:border-[#8EAE91]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#6E9E3E]">
                      {service.number}
                    </p>
                    <Icon className="h-5 w-5 text-[#176B3A]" aria-hidden="true" />
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-[#174B2D]">
                    {service.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#718075]">
                    {service.description}
                  </p>

                  <div className="mt-6 h-1 w-12 bg-[#E7C85B]" />
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
        <div className="flex flex-col items-start justify-between gap-7 border border-[#DCE4DC] bg-[#EDF5EC] p-6 sm:p-10 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {t('home.ctaBannerTag')}
            </p>
            <h2 className="mt-3 text-2xl font-bold text-[#174B2D]">
              {t('home.ctaBannerTitle')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#59685E]">
              {t('home.ctaBannerDesc')}
            </p>
          </div>

          <Link
            href="/register"
            className="inline-flex min-h-[46px] shrink-0 items-center gap-2 bg-[#176B3A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D]"
          >
            <span>{t('home.ctaBannerBtn')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-bold tracking-wide text-[#174B2D]">
              IMPACT GAM
            </p>
            <p className="mt-1 text-xs text-[#89958C]">
              {t('brand.subtitle')}
            </p>
          </div>
          <p className="text-xs text-[#89958C]">{t('home.rights')}</p>
        </div>
      </footer>
    </main>
  )
}
