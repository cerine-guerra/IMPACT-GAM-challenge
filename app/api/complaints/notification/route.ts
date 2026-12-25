
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { normalizeLocale, type Locale } from '@/lib/translations'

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

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }

    return entities[character]
  })
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const locale = normalizeLocale(cookieStore.get('impact-gam-lang')?.value)
  const m = ERR[locale]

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

    // 5. Check Mailjet configuration
    const apiKey = process.env.MAILJET_API_KEY
    const secretKey = process.env.MAILJET_SECRET_KEY
    const fromEmail = process.env.MAILJET_FROM_EMAIL
    const fromName = process.env.MAILJET_FROM_NAME || 'Impact GAM'

    if (!apiKey || !secretKey || !fromEmail) {
      console.error('Mailjet configuration is incomplete.')
      return NextResponse.json({ error: m.configErr }, { status: 500 })
    }

    // 6. Prepare safe email content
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

    // 7. Send the confirmation email through Mailjet
    const mailjetResponse = await fetch(
      'https://api.mailjet.com/v3.1/send',
      {
        method: 'POST',
        headers: {
          Authorization:
            `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          Messages: [
            {
              From: {
                Email: fromEmail,
                Name: fromName,
              },
              To: [
                {
                  Email: user.email,
                  Name: `${profile.first_name} ${profile.last_name}`,
                },
              ],
              Subject: `Confirmation de votre réclamation ${complaint.complaint_number}`,
              TextPart: textPart,
              HTMLPart: htmlPart,
            },
          ],
        }),
      }
    )

    const mailjetResult = await mailjetResponse.json()

    if (
      !mailjetResponse.ok ||
      mailjetResult?.Messages?.[0]?.Status !== 'success'
    ) {
      console.error('Mailjet sending failed:', mailjetResult)
      return NextResponse.json({ error: m.mailFail }, { status: 502 })
    }

    return NextResponse.json({ success: true, message: m.ok })
  } catch (error) {
    console.error('Complaint notification error:', error)
    return NextResponse.json({ error: m.internal }, { status: 500 })
  }
}
