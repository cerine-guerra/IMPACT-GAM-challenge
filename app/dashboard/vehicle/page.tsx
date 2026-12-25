import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import PortalHeader from '@/components/portal-header'
import VehicleLogbookClient, {
  type VehicleLogbookEntry,
} from './vehicle-logbook-client'

export const instant = false

export default async function VehicleLogbookPage() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('requested_account_type, client_verified_at')
    .eq('id', user.id)
    .maybeSingle()

  if (
    !profile ||
    profile.requested_account_type !== 'client' ||
    !profile.client_verified_at
  ) {
    redirect('/dashboard')
  }

  const { data } = await supabase.rpc('get_my_vehicle_logbooks')
  const entries = (data || []) as VehicleLogbookEntry[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="vehicle" />

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <section className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            Entretien & Rappels automatiques
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#174B2D]">
            Mes informations du véhicule
          </h1>
          <p className="mt-2 text-sm text-[#718075]">
            Suivez votre vidange, votre contrôle technique (rappel 15 jours avant
            échéance), vos pneus et votre filtre à air.
          </p>
        </section>

        <VehicleLogbookClient entries={entries} />
      </div>
    </main>
  )
}
