import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { escapeHtml, sendIdempotentMailjetEmail } from '@/lib/api-security'

type ReminderItem = {
  kind: 'policy_expiry_10d' | 'tech_inspection_15d'
  user_id: string
  policy_number: string
  vehicle_registration?: string | null
  due_date: string
  days_left: number
  agency_name?: string | null
  wants_email: boolean
  idempotency_key: string
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  // Allow either Vercel Cron Bearer CRON_SECRET or an authenticated Staff user
  let authorized = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`)

  if (!authorized) {
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: isStaff } = await supabase.rpc('is_staff')
        if (isStaff) authorized = true
      }
    } catch {
      authorized = false
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const admin = createAdminClient()
    const { data, error } = await admin.rpc('generate_scheduled_reminders')

    if (error) {
      console.error('Scheduled reminders RPC error:', error.message)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const payload = (data || {}) as {
      run_date_algiers: string
      created_count: number
      items: ReminderItem[]
    }

    let emailsSent = 0
    let emailsSkipped = 0

    for (const item of payload.items || []) {
      if (!item.wants_email) {
        emailsSkipped++
        continue
      }

      const { data: userRes } = await admin.auth.admin.getUserById(item.user_id)
      const email = userRes?.user?.email
      if (!email) {
        emailsSkipped++
        continue
      }

      const isExpiry = item.kind === 'policy_expiry_10d'
      const subject = isExpiry
        ? `Rappel échéance GAM — Contrat ${item.policy_number}`
        : `Rappel contrôle technique — ${item.vehicle_registration || item.policy_number}`

      const textPart = isExpiry
        ? `Bonjour,\n\nVotre contrat GAM ${item.policy_number} arrive à échéance le ${item.due_date} (dans ${item.days_left} jour(s)). Connectez-vous à votre espace client Impact GAM pour demander votre renouvellement.\n\nGAM Assurance`
        : `Bonjour,\n\nLe contrôle technique de votre véhicule (${item.vehicle_registration || item.policy_number}) expire le ${item.due_date} (dans ${item.days_left} jour(s)).\n\nGAM Assurance`

      const htmlPart = `
        <div style="font-family:Arial,sans-serif;color:#17251C;max-width:600px;margin:auto;">
          <h2 style="color:#176B3A;">${escapeHtml(subject)}</h2>
          <p>${escapeHtml(textPart).replace(/\n/g, '<br>')}</p>
          <hr style="border:none;border-top:1px solid #ddd;margin-top:24px;">
          <p style="font-size:12px;color:#718075;">GAM Assurance — Rappel automatique programmé.</p>
        </div>
      `

      const sent = await sendIdempotentMailjetEmail({
        idempotencyKey: `cron-email:${item.idempotency_key}`,
        eventType: item.kind,
        toEmail: email,
        subject,
        textPart,
        htmlPart,
      })

      if (sent.ok && !sent.skippedDuplicate) emailsSent++
      else emailsSkipped++
    }

    // Optional daily keep-warm ping only when an external AI Space is explicitly enabled
    let aiServiceWarmed = false
    const aiServiceUrl =
      process.env.AI_USE_EXTERNAL_SPACE === 'true'
        ? process.env.AI_SERVICE_URL?.trim().replace(/\/$/, '')
        : ''
    if (aiServiceUrl) {
      try {
        const ping = await fetch(`${aiServiceUrl}/health`, {
          signal: AbortSignal.timeout(10_000),
        })
        aiServiceWarmed = ping.ok
      } catch {
        aiServiceWarmed = false
      }
    }

    return NextResponse.json({
      success: true,
      run_date_algiers: payload.run_date_algiers,
      notifications_created: payload.created_count,
      emails_sent: emailsSent,
      emails_skipped: emailsSkipped,
      ai_service_warmed: aiServiceWarmed,
    })
  } catch (err) {
    console.error('Cron reminders error:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
