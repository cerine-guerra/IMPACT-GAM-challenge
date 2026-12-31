import { createAdminClient } from '@/lib/supabase/admin'

// Lightweight in-memory sliding-window rate limiter per process instance (bounded against unbounded growth)
const buckets = new Map<string, { count: number; resetAt: number }>()
const MAX_BUCKETS = 500

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(k)
    }
  }

  const existing = buckets.get(key)

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSec: 0 }
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return { allowed: true, retryAfterSec: 0 }
}

export function verifySameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite.toLowerCase() === 'cross-site') {
    return false
  }
  const origin = request.headers.get('origin')
  if (!origin) return true // Non-browser / server-to-server calls
  const host = request.headers.get('host')
  if (!host) return true
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

/**
 * Idempotent Mailjet sender with retry/backoff and audit persistence in email_dispatch_logs.
 */
export async function sendIdempotentMailjetEmail(params: {
  idempotencyKey: string
  eventType: string
  toEmail: string
  subject: string
  textPart: string
  htmlPart: string
}): Promise<{ ok: boolean; skippedDuplicate?: boolean; error?: string }> {
  const admin = createAdminClient()

  // 1. Check idempotency ledger
  const { data: existing } = await admin
    .from('email_dispatch_logs')
    .select('id, status')
    .eq('idempotency_key', params.idempotencyKey)
    .maybeSingle()

  if (existing && existing.status === 'sent') {
    return { ok: true, skippedDuplicate: true }
  }

  const apiKey = process.env.MAILJET_API_KEY
  const secretKey = process.env.MAILJET_SECRET_KEY
  const fromEmail = process.env.MAILJET_FROM_EMAIL
  const fromName = process.env.MAILJET_FROM_NAME || 'GAM Assurance'

  if (!apiKey || !secretKey || !fromEmail) {
    await admin.from('email_dispatch_logs').upsert(
      {
        idempotency_key: params.idempotencyKey,
        event_type: params.eventType,
        recipient_email: params.toEmail,
        status: 'failed',
        provider_response: 'Mailjet configuration incomplete',
      },
      { onConflict: 'idempotency_key' }
    )
    return { ok: false, error: 'config' }
  }

  // 2. Retry up to 2 times with short backoff on transient 5xx/network errors
  let lastError = 'Mailjet request failed'
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch('https://api.mailjet.com/v3.1/send', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          Messages: [
            {
              From: { Email: fromEmail, Name: fromName },
              To: [{ Email: params.toEmail }],
              Subject: params.subject,
              TextPart: params.textPart,
              HTMLPart: params.htmlPart,
            },
          ],
        }),
      })

      const result = await response.json().catch(() => ({}))
      if (response.ok && result?.Messages?.[0]?.Status === 'success') {
        await admin.from('email_dispatch_logs').upsert(
          {
            idempotency_key: params.idempotencyKey,
            event_type: params.eventType,
            recipient_email: params.toEmail,
            status: 'sent',
            provider_response: JSON.stringify(result.Messages[0]).slice(0, 500),
          },
          { onConflict: 'idempotency_key' }
        )
        return { ok: true }
      }

      lastError = JSON.stringify(result).slice(0, 500)
      if (response.status < 500) break
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error'
    }

    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 350))
    }
  }

  await admin.from('email_dispatch_logs').upsert(
    {
      idempotency_key: params.idempotencyKey,
      event_type: params.eventType,
      recipient_email: params.toEmail,
      status: 'failed',
      provider_response: lastError,
    },
    { onConflict: 'idempotency_key' }
  )

  return { ok: false, error: lastError }
}
