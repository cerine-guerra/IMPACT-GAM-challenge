import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import PortalHeader from '@/components/portal-header'
import PageIntro from '@/components/page-intro'
import VehicleLogbookClient, {
  type VehicleLogbookEntry,
} from './vehicle-logbook-client'

export const instant = false

export default async function VehicleLogbookPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()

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
        <PageIntro
          initialLocale={locale}
          tagKey="vehicle.tag"
          titleKey="vehicle.title"
          subKey="vehicle.sub"
        />

        <VehicleLogbookClient entries={entries} />
      </div>
    </main>
  )
}
