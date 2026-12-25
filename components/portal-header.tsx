import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NotificationBell from './notification-bell'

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

async function logoutAction() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default function PortalHeader({
  accountType,
  activePath,
}: PortalHeaderProps) {
  const navItems: {
    key: PortalHeaderProps['activePath']
    href: string
    label: string
    clientOnly?: boolean
  }[] = [
    { key: 'dashboard', href: '/dashboard', label: 'Accueil' },
    { key: 'claims', href: '/dashboard/claims', label: 'Sinistres', clientOnly: true },
    { key: 'complaints', href: '/dashboard/complaints', label: 'Réclamations', clientOnly: true },
    { key: 'quotes', href: '/dashboard/quotes', label: 'Mes devis' },
    { key: 'vehicle', href: '/dashboard/vehicle', label: 'Carnet véhicule', clientOnly: true },
    { key: 'agencies', href: '/dashboard/agencies', label: 'Agences & Utile' },
  ]

  const visibleItems = navItems.filter(
    (item) => accountType === 'client' || !item.clientOnly
  )

  return (
    <header className="border-b border-[#E1E8E0] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
            GAM
          </div>

          <div>
            <p className="text-sm font-bold tracking-wide text-[#174B2D]">
              IMPACT GAM
            </p>
            <p className="text-xs text-[#718075]">
              {accountType === 'client' ? 'Espace client' : 'Espace prospect'}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <NotificationBell />
          <form action={logoutAction}>
            <button
              type="submit"
              className="border border-[#D5DED6] px-4 py-2 text-xs font-semibold text-[#287044] transition hover:bg-[#F4F6F2] sm:text-sm"
            >
              Déconnexion
            </button>
          </form>
        </div>
      </div>

      {/* Navigation bar */}
      <nav className="border-t border-[#EDF1EC] bg-[#FAFBF9]">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 py-2 sm:px-8">
          {visibleItems.map((item) => {
            const isActive = item.key === activePath
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`whitespace-nowrap px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? 'bg-[#176B3A] text-white'
                    : 'text-[#3F5346] hover:bg-[#EDF5EC] hover:text-[#174B2D]'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      <div className="h-1 bg-[#176B3A]" />
    </header>
  )
}
