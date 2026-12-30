import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  checkRateLimit,
  escapeHtml,
  sendIdempotentMailjetEmail,
  verifySameOrigin,
} from '@/lib/api-security'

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

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) {
    return NextResponse.json({ error: 'Staff access required' }, { status: 403 })
  }

  const rl = checkRateLimit(`schedule-engineer:${user.id}`, 30, 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  let body: {
    declarationId?: string
    confirmedDate?: string
    engineerName?: string | null
    notes?: string | null
    overrideSeverity?: string | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const declarationId = body.declarationId?.trim()
  const confirmedDate = body.confirmedDate?.trim()
  if (!declarationId || !confirmedDate || !/^\d{4}-\d{2}-\d{2}$/.test(confirmedDate)) {
    return NextResponse.json(
      { error: 'Valid declarationId and confirmedDate (YYYY-MM-DD) are required' },
      { status: 400 }
    )
  }

  const { data: saved, error: rpcErr } = await supabase.rpc(
    'staff_schedule_engineer_inspection',
    {
      p_declaration_id: declarationId,
      p_confirmed_date: confirmedDate,
      p_engineer_name: body.engineerName?.trim() || null,
      p_notes: body.notes?.trim() || null,
      p_override_severity: body.overrideSeverity?.trim() || null,
    }
  )

  if (rpcErr) {
    return NextResponse.json({ error: rpcErr.message }, { status: 500 })
  }

  // Best-effort idempotent customer email (never contains internal DZD ranges)
  let emailSent = false
  try {
    const admin = createAdminClient()
    const { data: decl } = await admin
      .from('pre_declarations')
      .select('user_id, agency_name, policies(policy_number)')
      .eq('id', declarationId)
      .maybeSingle()

    if (decl?.user_id) {
      const { data: pref } = await admin
        .from('notification_preferences')
        .select('email_claims')
        .eq('user_id', decl.user_id)
        .maybeSingle()

      const wantsEmail = pref ? pref.email_claims !== false : true
      if (wantsEmail) {
        const { data: uRes } = await admin.auth.admin.getUserById(decl.user_id)
        const toEmail = uRes?.user?.email
        if (toEmail) {
          const policyRel = decl.policies as
            | { policy_number?: string }
            | { policy_number?: string }[]
            | null
          const policyNumber =
            (Array.isArray(policyRel)
              ? policyRel[0]?.policy_number
              : policyRel?.policy_number) || ''
          const engineerStr = body.engineerName?.trim()
            ? ` (${body.engineerName.trim()})`
            : ''
          const subject = `Rendez-vous d'expertise GAM confirmé · ${policyNumber}`
          const textPart = `Bonjour,\n\nSuite à votre pré-déclaration de sinistre (contrat ${policyNumber}), votre rendez-vous avec l'expert automobile GAM${engineerStr} est programmé pour le ${confirmedDate}.\n\nAgence : ${decl.agency_name || 'Votre agence GAM'}\n${body.notes?.trim() ? `Instructions : ${body.notes.trim()}\n` : ''}\nConsultez votre espace client Impact GAM pour plus de détails.\n\nGAM Assurance`
          const htmlPart = `
            <div style="font-family:Arial,sans-serif;color:#17251C;max-width:600px;margin:auto;">
              <h2 style="color:#176B3A;">${escapeHtml(subject)}</h2>
              <p>${escapeHtml(textPart).replace(/\n/g, '<br>')}</p>
              <hr style="border:none;border-top:1px solid #ddd;margin-top:24px;">
              <p style="font-size:12px;color:#718075;">GAM Assurance — Notification automatique d'expertise.</p>
            </div>
          `
          const res = await sendIdempotentMailjetEmail({
            idempotencyKey: `engineer-sched:${declarationId}:${confirmedDate}`,
            eventType: 'engineer_inspection_scheduled',
            toEmail,
            subject,
            textPart,
            htmlPart,
          })
          emailSent = Boolean(res.ok && !res.skippedDuplicate)
        }
      }
    }
  } catch (err) {
    console.error('Engineer appointment email error:', err)
  }

  return NextResponse.json({
    success: true,
    assessment: saved,
    email_sent: emailSent,
  })
}
