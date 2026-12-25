import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { normalizeLocale, type Locale } from '@/lib/translations'
import {
  checkRateLimit,
  escapeHtml,
  sendIdempotentMailjetEmail,
  verifySameOrigin,
} from '@/lib/api-security'

const ERR: Record<Locale, Record<string, string>> = {
  fr: {
    origin: 'Origine de requête non autorisée.',
    rate: 'Trop de requêtes. Veuillez patienter.',
    auth: 'Non autorisé.',
    denied: 'Accès refusé.',
    invalid: 'Référence de devis invalide.',
    notFound: 'Devis introuvable.',
    noEmail: 'Adresse e-mail du client introuvable.',
    sendFail: 'Échec de l’envoi de la notification.',
    ok: 'Notification devis envoyée.',
    internal: 'Erreur interne du serveur.',
  },
  en: {
    origin: 'Unauthorized request origin.',
    rate: 'Too many requests. Please wait a moment.',
    auth: 'Unauthorized.',
    denied: 'Access denied.',
    invalid: 'Invalid quote reference.',
    notFound: 'Quote not found.',
    noEmail: 'Customer email address not found.',
    sendFail: 'Failed to send notification.',
    ok: 'Quote notification sent.',
    internal: 'Internal server error.',
  },
  ar: {
    origin: 'مصدر الطلب غير مصرح به.',
    rate: 'طلبات كثيرة جداً. يرجى الانتظار قليلاً.',
    auth: 'غير مصرح.',
    denied: 'تم رفض الوصول.',
    invalid: 'مرجع عرض السعر غير صالح.',
    notFound: 'عرض السعر غير موجود.',
    noEmail: 'البريد الإلكتروني للزبون غير موجود.',
    sendFail: 'فشل إرسال الإشعار.',
    ok: 'تم إرسال إشعار عرض السعر.',
    internal: 'خطأ داخلي في الخادم.',
  },
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const locale = normalizeLocale(cookieStore.get('impact-gam-lang')?.value)
  const m = ERR[locale]

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: m.origin }, { status: 403 })
  }

  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: m.auth }, { status: 401 })
    }

    const rl = checkRateLimit(`quote-notif:${user.id}`, 20, 60_000)
    if (!rl.allowed) {
      return NextResponse.json({ error: m.rate }, { status: 429 })
    }

    const { data: isStaff } = await supabase.rpc('is_staff')
    if (!isStaff) {
      return NextResponse.json({ error: m.denied }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const quoteId = body?.quoteId
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    if (typeof quoteId !== 'string' || !uuidPattern.test(quoteId)) {
      return NextResponse.json({ error: m.invalid }, { status: 400 })
    }

    const admin = createAdminClient()
    const { data: quote } = await admin
      .from('quotes')
      .select(
        'id, quote_number, user_id, contract_type, selected_pack, estimated_premium_dzd, status, staff_note'
      )
      .eq('id', quoteId)
      .maybeSingle()

    if (!quote) {
      return NextResponse.json({ error: m.notFound }, { status: 404 })
    }

    const { data: prefs } = await admin
      .from('notification_preferences')
      .select('email_quotes')
      .eq('user_id', quote.user_id)
      .maybeSingle()

    if (prefs && prefs.email_quotes === false) {
      return NextResponse.json({ success: true, skippedByPreference: true })
    }

    const { data: customerData } = await admin.auth.admin.getUserById(
      quote.user_id
    )
    const customerEmail = customerData?.user?.email
    if (!customerEmail) {
      return NextResponse.json({ error: m.noEmail }, { status: 500 })
    }

    const dispatch = await sendIdempotentMailjetEmail({
      idempotencyKey: `quote-ready:${quote.id}:${quote.status}`,
      eventType: 'quote_ready',
      toEmail: customerEmail,
      subject: `Votre devis GAM ${quote.quote_number} est prêt`,
      textPart: `Bonjour,\n\nVotre devis ${quote.quote_number} (${quote.contract_type} — ${quote.selected_pack}) est désormais prêt dans votre espace client Impact GAM.\n\nGAM Assurance`,
      htmlPart: `
        <div style="font-family:Arial,sans-serif;color:#17251C;max-width:600px;margin:auto;">
          <h2 style="color:#176B3A;">Votre devis GAM est prêt</h2>
          <p>Bonjour,</p>
          <p>Votre demande de devis a été traitée par nos conseillers :</p>
          <p><strong>Référence :</strong> ${escapeHtml(quote.quote_number)}</p>
          <p><strong>Branche :</strong> ${escapeHtml(quote.contract_type)}</p>
          <p><strong>Formule :</strong> ${escapeHtml(quote.selected_pack)}</p>
          ${quote.staff_note ? `<div style="background:#F4F6F2;padding:12px;border-left:4px solid #176B3A;">${escapeHtml(quote.staff_note)}</div>` : ''}
          <p style="margin-top:20px;">Connectez-vous à votre espace client Impact GAM pour consulter votre offre.</p>
          <hr style="border:none;border-top:1px solid #ddd;margin-top:24px;">
          <p style="font-size:12px;color:#718075;">GAM Assurance — Notification automatique.</p>
        </div>
      `,
    })

    if (!dispatch.ok) {
      return NextResponse.json({ error: m.sendFail }, { status: 502 })
    }

    return NextResponse.json({
      success: true,
      message: m.ok,
      skippedDuplicate: dispatch.skippedDuplicate || false,
    })
  } catch (error) {
    console.error('Quote notification error:', error)
    return NextResponse.json({ error: m.internal }, { status: 500 })
  }
}
