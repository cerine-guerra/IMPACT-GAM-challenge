
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { normalizeLocale, type Locale } from '@/lib/translations'
import {
  checkRateLimit,
  escapeHtml,
  sendIdempotentMailjetEmail,
  verifySameOrigin,
} from '@/lib/api-security'

const ERR: Record<Locale, Record<string, string>> = {
  fr: {
    auth: 'Authentification requise.',
    invalidId: 'Référence de réclamation invalide.',
    fetchErr: 'Impossible de récupérer la réclamation.',
    notFound: 'Réclamation introuvable.',
    profileErr: 'Impossible de récupérer le profil client.',
    configErr: 'Service de notification indisponible.',
    mailFail: 'L’envoi de l’e-mail de confirmation a échoué.',
    ok: 'E-mail de confirmation envoyé.',
    internal: 'Une erreur interne est survenue.',
  },
  en: {
    auth: 'Authentication required.',
    invalidId: 'Invalid complaint reference.',
    fetchErr: 'Could not retrieve the complaint.',
    notFound: 'Complaint not found.',
    profileErr: 'Could not retrieve customer profile.',
    configErr: 'Notification service unavailable.',
    mailFail: 'Confirmation email could not be sent.',
    ok: 'Confirmation email sent.',
    internal: 'An internal error occurred.',
  },
  ar: {
    auth: 'المصادقة مطلوبة.',
    invalidId: 'مرجع الشكوى غير صالح.',
    fetchErr: 'تعذر استرجاع بيانات الشكوى.',
    notFound: 'الشكوى غير موجودة.',
    profileErr: 'تعذر استرجاع الملف الشخصي للزبون.',
    configErr: 'خدمة الإشعارات غير متوفرة حالياً.',
    mailFail: 'فشل إرسال بريد التأكيد.',
    ok: 'تم إرسال بريد التأكيد بنجاح.',
    internal: 'حدث خطأ داخلي غير متوقع.',
  },
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const locale = normalizeLocale(cookieStore.get('impact-gam-lang')?.value)
  const m = ERR[locale]

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: m.auth }, { status: 403 })
  }

  try {
    const supabase = await createClient()

    // 1. Authenticate the customer
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user || !user.email) {
      return NextResponse.json({ error: m.auth }, { status: 401 })
    }

    const rl = checkRateLimit(`complaint-notif:${user.id}`, 10, 60_000)
    if (!rl.allowed) {
      return NextResponse.json({ error: m.mailFail }, { status: 429 })
    }

    // 2. Validate the complaint ID
    const body = await request.json().catch(() => null)
    const complaintId = body?.complaintId

    if (
      typeof complaintId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        complaintId
      )
    ) {
      return NextResponse.json({ error: m.invalidId }, { status: 400 })
    }

    // 3. Retrieve only this customer's complaints
    const { data: complaints, error: complaintsError } =
      await supabase.rpc('get_my_complaints')

    if (complaintsError || !Array.isArray(complaints)) {
      console.error('Complaint retrieval error:', complaintsError?.message)
      return NextResponse.json({ error: m.fetchErr }, { status: 500 })
    }

    const complaint = complaints.find(
      (item: { id: string }) => item.id === complaintId
    )

    if (!complaint) {
      return NextResponse.json({ error: m.notFound }, { status: 404 })
    }

    // 4. Retrieve customer information
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      console.error('Profile retrieval error:', profileError?.message)
      return NextResponse.json({ error: m.profileErr }, { status: 500 })
    }

    // 5. Prepare safe email content
    const customerName = escapeHtml(
      `${profile.first_name} ${profile.last_name}`
    )
    const complaintNumber = escapeHtml(complaint.complaint_number)
    const subject = escapeHtml(complaint.subject)
    const description = escapeHtml(complaint.description)
    const category = escapeHtml(complaint.category)
    const policyNumber = complaint.policy_number
      ? escapeHtml(complaint.policy_number)
      : 'Aucun contrat associé'

    const textPart = `
Bonjour ${profile.first_name} ${profile.last_name},

Votre réclamation a bien été enregistrée dans votre espace client GAM.

Référence : ${complaint.complaint_number}
Objet : ${complaint.subject}
Catégorie : ${complaint.category}
Contrat : ${complaint.policy_number || 'Aucun contrat associé'}

Description :
${complaint.description}

Votre réclamation est enregistrée. Cela ne signifie pas qu'elle a déjà été traitée.

Cordialement,
L'équipe Impact GAM
    `.trim()

    const htmlPart = `
      <div style="font-family: Arial, sans-serif; color: #26352B; max-width: 600px; margin: auto; line-height: 1.6;">
        <div style="background-color: #176B3A; padding: 24px; color: white;">
          <h2 style="margin: 0;">GAM Assurance</h2>
          <p style="margin: 6px 0 0;">Confirmation de réception</p>
        </div>

        <div style="padding: 24px; background-color: #F4F6F2;">
          <p>Bonjour ${customerName},</p>

          <p>
            Nous vous confirmons que votre réclamation a bien été enregistrée
            dans votre espace client.
          </p>

          <div style="background-color: white; padding: 18px; border-left: 4px solid #176B3A;">
            <p><strong>Référence :</strong> ${complaintNumber}</p>
            <p><strong>Objet :</strong> ${subject}</p>
            <p><strong>Catégorie :</strong> ${category}</p>
            <p><strong>Contrat :</strong> ${policyNumber}</p>
          </div>

          <h3>Description</h3>
          <p style="white-space: pre-wrap;">${description}</p>

          <p>
            Votre réclamation a été enregistrée. Cette confirmation ne signifie
            pas qu'elle a déjà été traitée.
          </p>

          <p>Vous pouvez consulter son suivi depuis votre espace client.</p>

          <p>Cordialement,<br><strong>L'équipe Impact GAM</strong></p>
        </div>
      </div>
    `

    // 7. Send idempotent confirmation email through Mailjet with retry & audit log
    const dispatch = await sendIdempotentMailjetEmail({
      idempotencyKey: `complaint-confirmation:${complaint.id}`,
      eventType: 'complaint_confirmation',
      toEmail: user.email,
      subject: `Confirmation de votre réclamation ${complaint.complaint_number}`,
      textPart,
      htmlPart,
    })

    if (!dispatch.ok) {
      return NextResponse.json(
        { error: dispatch.error === 'config' ? m.configErr : m.mailFail },
        { status: dispatch.error === 'config' ? 500 : 502 }
      )
    }

    return NextResponse.json({
      success: true,
      message: m.ok,
      skippedDuplicate: dispatch.skippedDuplicate || false,
    })
  } catch (error) {
    console.error('Complaint notification error:', error)
    return NextResponse.json({ error: m.internal }, { status: 500 })
  }
}
