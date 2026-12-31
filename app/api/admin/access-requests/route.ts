import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkRateLimit, verifySameOrigin } from '@/lib/api-security'

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,72}$/

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Administrator privileges required' },
      { status: 403 }
    )
  }

  const rl = checkRateLimit(`admin-access:${user.id}`, 30, 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
  }

  let body: {
    action?: 'review' | 'revoke_user' | 'provision'
    requestId?: string
    decision?: 'approved' | 'rejected' | 'revoked'
    note?: string
    targetUserId?: string
    email?: string
    password?: string
    fullName?: string
    department?: string
    employeeCode?: string
    role?: 'staff' | 'admin'
  }

  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (body.action === 'review') {
    if (!body.requestId || !body.decision) {
      return NextResponse.json(
        { error: 'requestId and decision are required' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase.rpc('admin_review_access_request', {
      p_request_id: body.requestId,
      p_decision: body.decision,
      p_note: body.note || null,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, result: data })
  }

  if (body.action === 'revoke_user') {
    const targetUserId = body.targetUserId?.trim()
    if (!targetUserId) {
      return NextResponse.json({ error: 'targetUserId is required' }, { status: 400 })
    }
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: 'You cannot revoke your own administrator access.' },
        { status: 400 }
      )
    }

    const admin = createAdminClient()
    const { data: existingRole } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', targetUserId)
      .maybeSingle()

    if (!existingRole) {
      return NextResponse.json({ error: 'User has no internal role' }, { status: 404 })
    }

    await admin.from('user_roles').delete().eq('user_id', targetUserId)
    await admin
      .from('internal_access_requests')
      .update({
        status: 'revoked',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        review_note: body.note?.trim() || 'Accès révoqué par un administrateur',
      })
      .eq('user_id', targetUserId)

    await admin.from('staff_audit_logs').insert({
      actor_id: user.id,
      action_type: 'access_revoked',
      target_type: 'user_role',
      target_id: targetUserId,
      summary: `Révocation du rôle ${String(existingRole.role).toUpperCase()}`,
      metadata: { target_user_id: targetUserId, previous_role: existingRole.role },
    })

    return NextResponse.json({ success: true })
  }

  if (body.action === 'provision') {
    const email = (body.email || '').trim().toLowerCase()
    const password = body.password || ''
    const fullName = (body.fullName || '').trim()
    const department = (body.department || '').trim()
    const employeeCode = (body.employeeCode || '').trim()
    const role = body.role

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 })
    }
    if (!PASSWORD_REGEX.test(password)) {
      return NextResponse.json(
        {
          error:
            'Password must be at least 10 characters with uppercase, lowercase, and a number.',
        },
        { status: 400 }
      )
    }
    if (fullName.length < 3) {
      return NextResponse.json({ error: 'Full name is required.' }, { status: 400 })
    }
    if (role !== 'staff' && role !== 'admin') {
      return NextResponse.json({ error: 'Role must be staff or admin.' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message || 'Unable to provision account.' },
        { status: 400 }
      )
    }

    const userId = created.user.id
    const parts = fullName.split(/\s+/)
    await admin.from('profiles').upsert(
      {
        id: userId,
        first_name: parts[0] || fullName,
        last_name: parts.slice(1).join(' ') || '',
        requested_account_type: 'prospect',
      },
      { onConflict: 'id' }
    )

    await admin.from('user_roles').insert({ user_id: userId, role })

    await admin.from('internal_access_requests').insert({
      user_id: userId,
      email,
      full_name: fullName,
      department: department || 'Siège GAM Assurance',
      employee_code: employeeCode || null,
      requested_role: role,
      status: 'approved',
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      review_note: 'Créé et autorisé directement par un administrateur',
    })

    await admin.from('staff_audit_logs').insert({
      actor_id: user.id,
      action_type: 'access_provisioned',
      target_type: 'user_role',
      target_id: userId,
      summary: `Création directe ${role.toUpperCase()} : ${fullName} (${email})`,
      metadata: { target_user_id: userId, role, email },
    })

    return NextResponse.json({ success: true, user_id: userId, role })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}
