
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const instant = false

async function logout() {
  'use server'

  const supabase = await createClient()

  await supabase.auth.signOut()

  redirect('/login')
}

export default async function StaffDashboardPage() {
  await io()

  const supabase = await createClient()

  // 1. Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Verify staff permissions
  const { data: isStaff, error: roleError } =
    await supabase.rpc('is_staff')

  if (roleError || !isStaff) {
    redirect('/dashboard')
  }

  // 3. Display staff dashboard
  return (
    <main className="min-h-screen bg-[#F4F6F2]">
      <header className="border-b border-[#DCE4DC] bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#718075]">
              GAM Assurance
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D]">
              Espace Personnel
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="bg-[#EDF5EE] px-3 py-2 text-xs font-semibold text-[#176B3A]">
              Accès autorisé
            </span>

            <form action={logout}>
              <button
                type="submit"
                className="border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="text-2xl font-bold text-[#174B2D]">
          Tableau de bord
        </h2>

        <p className="mt-2 text-sm text-[#718075]">
          Bienvenue dans votre espace de gestion des réclamations.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/staff/complaints"
            className="border border-[#DCE4DC] bg-white p-6 transition hover:border-[#176B3A]"
          >
            <h3 className="font-bold text-[#174B2D]">
              Réclamations
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              Consulter et gérer les réclamations des clients.
            </p>

            <span className="mt-5 inline-block text-sm font-semibold text-[#176B3A]">
              Accéder →
            </span>
          </Link>
        </div>
      </div>
    </main>
  )
}
