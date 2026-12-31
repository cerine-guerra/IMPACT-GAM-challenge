import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export const instant = false

/**
 * Audit logs are strictly restricted to GAM Administrators.
 * Admins are routed to the unified Admin Console; regular staff are returned to /staff.
 */
export default async function StaffAuditRedirectPage() {
  await io()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (isAdmin) redirect('/admin')

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (isStaff) redirect('/staff')

  redirect('/dashboard')
}
