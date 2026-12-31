import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkRateLimit, verifySameOrigin } from '@/lib/api-security'

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,72}$/

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const rl = checkRateLimit(`internal-access:${ip}`, 5, 10 * 60_000)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait before trying again.' },
      { status: 429 }
    )
  }

  let body: {
    email?: string
    password?: string
    fullName?: string
    department?: string
    employeeCode?: string
    requestedRole?: string
  }

  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const email = (body.email || '').trim().toLowerCase()
  const password = body.password || ''
  const fullName = (body.fullName || '').trim()
  const department = (body.department || '').trim()
  const employeeCode = (body.employeeCode || '').trim()
  const requestedRole = (body.requestedRole || '').trim().toLowerCase()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 })
  }
  if (!PASSWORD_REGEX.test(password)) {
    return NextResponse.json(
      {
        error:
          'Password must be at least 10 characters and include uppercase, lowercase, and a number.',
      },
      { status: 400 }
    )
  }
  if (fullName.length < 3 || fullName.length > 100) {
    return NextResponse.json(
      { error: 'Full name must be between 3 and 100 characters.' },
      { status: 400 }
    )
  }
  if (!department || department.length > 100) {
    return NextResponse.json(
      { error: 'Department or agency name is required.' },
      { status: 400 }
    )
  }
  if (requestedRole !== 'staff' && requestedRole !== 'admin') {
    return NextResponse.json(
      { error: 'Requested role must be staff or admin.' },
      { status: 400 }
    )
  }

  try {
    const admin = createAdminClient()

    // Create auth account with ZERO elevated privileges in user_roles
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    })

    if (createErr || !created.user) {
      const status = createErr?.message?.toLowerCase().includes('already')
        ? 409
        : 400
      return NextResponse.json(
        { error: createErr?.message || 'Unable to create access request.' },
        { status }
      )
    }

    const userId = created.user.id
    const nameParts = fullName.split(/\s+/)
    const firstName = nameParts[0] || fullName
    const lastName = nameParts.slice(1).join(' ') || ''

    await admin.from('profiles').upsert(
      {
        id: userId,
        first_name: firstName,
        last_name: lastName,
        requested_account_type: 'prospect',
      },
      { onConflict: 'id' }
    )

    const { error: reqErr } = await admin
      .from('internal_access_requests')
      .insert({
        user_id: userId,
        email,
        full_name: fullName,
        department,
        employee_code: employeeCode || null,
        requested_role: requestedRole,
        status: 'pending',
      })

    if (reqErr) {
      // Roll back orphaned auth user on DB insert failure
      await admin.auth.admin.deleteUser(userId)
      return NextResponse.json({ error: reqErr.message }, { status: 500 })
    }

    // Notify all active GAM administrators about the new pending authorization request
    const { data: admins } = await admin
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')

    if (admins && admins.length > 0) {
      await admin.from('notifications').insert(
        admins.map((a) => ({
          user_id: a.user_id,
          type: 'system',
          title: `Nouvelle demande d’accès ${requestedRole.toUpperCase()}`,
          body: `${fullName} (${department}) attend votre autorisation administrateur.`,
          link: '/admin',
        }))
      )
    }

    return NextResponse.json({
      success: true,
      status: 'pending',
      requested_role: requestedRole,
    })
  } catch (err) {
    console.error('Internal access request error:', err)
    return NextResponse.json(
      { error: 'Internal server error while submitting access request.' },
      { status: 500 }
    )
  }
}
