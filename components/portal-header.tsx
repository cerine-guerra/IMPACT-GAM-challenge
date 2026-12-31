'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  FileWarning,
  MessageSquare,
  Calculator,
  Car,
  MapPin,
  LogOut,
  Menu,
  Smartphone,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import NotificationBell from './notification-bell'
import LanguageSwitcher from './language-switcher'

type PortalHeaderProps = {
  accountType: 'client' | 'prospect'
  activePath:
    | 'dashboard'
    | 'claims'
    | 'complaints'
    | 'quotes'
    | 'vehicle'
    | 'agencies'
}

export default function PortalHeader({
  accountType,
  activePath,
}: PortalHeaderProps) {
  const router = useRouter()
  const { t, locale } = useLanguage()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const navItems = [
    {
      key: 'dashboard' as const,
      href: '/dashboard',
      label: t('nav.home'),
      icon: LayoutDashboard,
      clientOnly: false,
    },
    {
      key: 'claims' as const,
      href: '/dashboard/claims',
      label: t('nav.claims'),
      icon: FileWarning,
      clientOnly: true,
    },
    {
      key: 'complaints' as const,
      href: '/dashboard/complaints',
      label: t('nav.complaints'),
      icon: MessageSquare,
      clientOnly: true,
    },
    {
      key: 'quotes' as const,
      href: '/dashboard/quotes',
      label: t('nav.quotes'),
      icon: Calculator,
      clientOnly: false,
    },
    {
      key: 'vehicle' as const,
      href: '/dashboard/vehicle',
      label: t('nav.vehicle'),
      icon: Car,
      clientOnly: true,
    },
    {
      key: 'agencies' as const,
      href: '/dashboard/agencies',
      label: t('nav.agencies'),
      icon: MapPin,
      clientOnly: false,
    },
  ]

  const visibleItems = navItems.filter(
    (item) => accountType === 'client' || !item.clientOnly
  )

  async function handleLogout() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E1E8E0] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-4">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#176B3A] text-xs font-black text-white sm:h-11 sm:w-11 sm:text-sm">
            GAM
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide text-[#174B2D]">
              IMPACT GAM
            </p>
            <p className="truncate text-xs text-[#718075]">
              {accountType === 'client'
                ? t('brand.clientSpace')
                : t('brand.prospectSpace')}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <NotificationBell />
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="hidden min-h-[36px] items-center gap-1.5 border border-[#D5DED6] px-3 py-1.5 text-xs font-semibold text-[#287044] transition hover:bg-[#F4F6F2] disabled:opacity-50 md:inline-flex"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center border border-[#D5DED6] bg-white text-[#174B2D] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop & tablet horizontal nav */}
      <nav className="hidden border-t border-[#EDF1EC] bg-[#FAFBF9] md:block">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 py-2 sm:px-8">
          {visibleItems.map((item) => {
            const Icon = item.icon
            const isActive = item.key === activePath
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? 'bg-[#176B3A] text-white'
                    : 'text-[#3F5346] hover:bg-[#EDF5EC] hover:text-[#174B2D]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Mobile collapsible drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E1E8E0] bg-white px-4 py-4 md:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-[#EDF1EC] pb-3 sm:hidden">
            <span className="text-xs font-semibold text-[#59685E]">
              FR / EN / AR
            </span>
            <LanguageSwitcher />
          </div>

          <nav className="grid grid-cols-1 gap-1.5">
            {visibleItems.map((item) => {
              const Icon = item.icon
              const isActive = item.key === activePath
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[44px] items-center gap-3 px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#176B3A] text-white'
                      : 'border border-[#EDF1EC] bg-[#FAFBF9] text-[#174B2D]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                window.dispatchEvent(
                  new CustomEvent('impact-gam:open-install-prompt')
                )
              }}
              className="mt-1 flex min-h-[44px] items-center gap-3 border border-[#D5E6D5] bg-[#EFF7ED] px-3.5 py-2.5 text-sm font-semibold text-[#176B3A]"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'ar'
                  ? 'تثبيت التطبيق على الشاشة الرئيسية'
                  : locale === 'en'
                    ? 'Install app on home screen'
                    : 'Installer l’application'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="mt-2 flex min-h-[44px] items-center justify-center gap-2 border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t('nav.logout')}</span>
            </button>
          </nav>
        </div>
      )}

      <div className="h-1 bg-[#176B3A]" />
    </header>
  )
}
