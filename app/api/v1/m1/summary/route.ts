import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: Request) {
  const providedKey = request.headers.get('x-gam-integration-key')
  const configuredKey = process.env.M1_INTEGRATION_API_KEY

  try {

    // Path 1: Authorized server-to-server M1 key (only if configured)
    if (configuredKey && providedKey && providedKey === configuredKey) {
      const admin = createAdminClient()
      const [
        profilesRes,
        policiesRes,
        complaintsRes,
        preDeclRes,
        docsRes,
        quotesRes,
      ] = await Promise.all([
        admin.from('profiles').select('requested_account_type, client_verified_at'),
        admin.from('policies').select('contract_status, contract_type, expiry_date'),
        admin.from('complaints').select('status'),
        admin.from('pre_declarations').select('id', { count: 'exact', head: true }),
        admin.from('pre_declaration_documents').select('status'),
        admin.from('quotes').select('status'),
      ])

      const profiles = profilesRes.data || []
      const policies = policiesRes.data || []
      const complaints = complaintsRes.data || []
      const docs = docsRes.data || []
      const quotes = quotesRes.data || []

      return NextResponse.json({
        source: 'impact-gam-m2',
        auth_mode: 'integration_key',
        generated_at: new Date().toISOString(),
        metrics: {
          users_total: profiles.length,
          clients_verified: profiles.filter(
            (p) => p.requested_account_type === 'client' && p.client_verified_at
          ).length,
          prospects: profiles.filter((p) => p.requested_account_type === 'prospect').length,
          policies_total: policies.length,
          complaints_total: complaints.length,
          complaints_open: complaints.filter((c) => !['resolved', 'closed'].includes(c.status)).length,
          pre_declarations_total: preDeclRes.count || 0,
          documents_total: docs.length,
          quotes_total: quotes.length,
        },
      })
    }

    // Path 2: Authenticated staff session
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required (staff session or x-gam-integration-key).' },
        { status: 401 }
      )
    }

    const { data: isStaff, error: roleError } = await supabase.rpc('is_staff')
    if (roleError || !isStaff) {
      return NextResponse.json(
        { error: 'Access denied. Staff role required.' },
        { status: 403 }
      )
    }

    const { data: metrics, error: metricsError } = await supabase.rpc(
      'get_admin_dashboard_metrics'
    )

    if (metricsError) {
      return NextResponse.json(
        { error: 'Unable to load platform metrics.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      source: 'impact-gam-m2',
      auth_mode: 'staff_session',
      generated_at: new Date().toISOString(),
      metrics,
    })
  } catch (error) {
    console.error('M1 summary API error:', error)
    return NextResponse.json(
      { error: 'Internal server error.' },
      { status: 500 }
    )
  }
}
