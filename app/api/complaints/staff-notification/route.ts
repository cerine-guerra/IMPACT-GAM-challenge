
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { normalizeLocale, type Locale } from '@/lib/translations'

const STAFF_API_ERR: Record<Locale, Record<string, string>> = {
  fr: {
    auth: 'Non autorisé.',
    denied: 'Accès refusé.',
    invalid: 'Données invalides.',
    fetchErr: 'Impossible de récupérer la réclamation.',
    notFound: 'Réclamation introuvable.',
    invalidMsg: 'Identifiant du message invalide.',
    unauthMsg: 'Réponse introuvable ou non autorisée.',
    unknownStatus: 'Statut inconnu.',
    noEmail: 'Adresse e-mail du client introuvable.',
    configErr: 'Configuration e-mail incomplète.',
    sendFail: 'Échec de l’envoi de la notification.',
    ok: 'Notification acceptée par Mailjet.',
    internal: 'Une erreur interne est survenue.',
  },
  en: {
    auth: 'Unauthorized.',
    denied: 'Access denied.',
    invalid: 'Invalid payload.',
    fetchErr: 'Could not retrieve the complaint.',
    notFound: 'Complaint not found.',
    invalidMsg: 'Invalid message ID.',
    unauthMsg: 'Reply not found or unauthorized.',
    unknownStatus: 'Unknown status.',
    noEmail: 'Customer email address not found.',
    configErr: 'Incomplete email configuration.',
    sendFail: 'Failed to dispatch notification.',
    ok: 'Notification accepted by Mailjet.',
    internal: 'An internal error occurred.',
  },
  ar: {
    auth: 'غير مصرح.',
    denied: 'تم رفض الوصول.',
    invalid: 'بيانات غير صالحة.',
    fetchErr: 'تعذر استرجاع الشكوى.',
    notFound: 'الشكوى غير موجودة.',
    invalidMsg: 'معرّف الرسالة غير صالح.',
    unauthMsg: 'الرد غير موجود أو غير مصرح به.',
    unknownStatus: 'حالة غير معروفة.',
    noEmail: 'البريد الإلكتروني للزبون غير موجود.',
    configErr: 'إعدادات البريد الإلكتروني غير مكتملة.',
    sendFail: 'فشل إرسال الإشعار.',
    ok: 'تم قبول الإشعار للإرسال بنجاح.',
    internal: 'حدث خطأ داخلي غير متوقع.',
  },
}


function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const locale = normalizeLocale(cookieStore.get('impact-gam-lang')?.value)
  const m = STAFF_API_ERR[locale]

  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: m.auth }, { status: 401 })
    }

    const { data: isStaff, error: roleError } =
      await supabase.rpc('is_staff')

    if (roleError || !isStaff) {
      return NextResponse.json({ error: m.denied }, { status: 403 })
    }

    const body = await request.json()
    const { complaintId, eventType, messageId } = body

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    if (
      typeof complaintId !== 'string' ||
      !uuidPattern.test(complaintId) ||
      !['staff_reply', 'status_update'].includes(eventType)
    ) {
      return NextResponse.json({ error: m.invalid }, { status: 400 })
    }

    const { data: complaints, error: complaintsError } =
      await supabase.rpc('get_staff_complaints')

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

    let emailSubject = ''
    let emailHeading = ''
    let emailContent = ''

    if (eventType === 'staff_reply') {
      if (typeof messageId !== 'string' || !uuidPattern.test(messageId)) {
        return NextResponse.json({ error: m.invalidMsg }, { status: 400 })
      }

      // Verify that this is a real reply from the current staff member.
      const message = (complaint.messages || []).find(
        (item: {
          id: string
          sender_id: string | null
          sender_type: string
          message: string
        }) => item.id === messageId
      )

      if (
        !message ||
        message.sender_type !== 'staff' ||
        message.sender_id !== user.id
      ) {
        return NextResponse.json({ error: m.unauthMsg }, { status: 403 })
      }

      emailSubject = `Nouvelle réponse à votre réclamation ${complaint.complaint_number}`
      emailHeading = 'GAM a répondu à votre réclamation'
      emailContent = `
        <p>Une nouvelle réponse a été ajoutée à votre réclamation.</p>
        <p><strong>Référence :</strong> ${escapeHtml(complaint.complaint_number)}</p>
        <p><strong>Objet :</strong> ${escapeHtml(complaint.subject)}</p>
        <p><strong>Réponse de GAM :</strong></p>
        <div style="background:#f4f6f2;padding:16px;border-radius:8px;white-space:pre-wrap;">
          ${escapeHtml(message.message)}
        </div>
      `
    }

    if (eventType === 'status_update') {
      const labels: Record<string, string> = {
        received: 'Reçue',
        under_review: 'En cours de traitement',
        awaiting_customer: 'En attente du client',
        resolved: 'Résolue',
        closed: 'Clôturée',
      }

      const statusLabel = labels[complaint.status]

      if (!statusLabel) {
        return NextResponse.json({ error: m.unknownStatus }, { status: 400 })
      }

      emailSubject = `Mise à jour de votre réclamation ${complaint.complaint_number}`
      emailHeading = 'Le statut de votre réclamation a changé'
      emailContent = `
        <p>Le statut de votre réclamation a été mis à jour.</p>
        <p><strong>Référence :</strong> ${escapeHtml(complaint.complaint_number)}</p>
        <p><strong>Objet :</strong> ${escapeHtml(complaint.subject)}</p>
        <p><strong>Nouveau statut :</strong> ${escapeHtml(statusLabel)}</p>
      `
    }

    // Retrieve the customer's email using the server-only admin client.
    const admin = createAdminClient()

    const { data: customerData, error: customerError } =
      await admin.auth.admin.getUserById(complaint.user_id)

    const customerEmail = customerData?.user?.email

    if (customerError || !customerEmail) {
      console.error('Customer email retrieval error:', customerError?.message)

      return NextResponse.json({ error: m.noEmail }, { status: 500 })
    }

    // Verify Mailjet configuration.
    const apiKey = process.env.MAILJET_API_KEY
    const secretKey = process.env.MAILJET_SECRET_KEY
    const fromEmail = process.env.MAILJET_FROM_EMAIL
    const fromName = process.env.MAILJET_FROM_NAME || 'GAM Assurance'

    if (!apiKey || !secretKey || !fromEmail) {
      console.error('Mailjet environment configuration is incomplete.')

      return NextResponse.json({ error: m.configErr }, { status: 500 })
    }

    // Send the notification.
    const mailjetResponse = await fetch(
      'https://api.mailjet.com/v3.1/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(
            `${apiKey}:${secretKey}`
          ).toString('base64')}`,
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
                  Email: customerEmail,
                },
              ],
              Subject: emailSubject,
              TextPart: `${emailHeading}\n\n${complaint.complaint_number}\n${complaint.subject}`,
              HTMLPart: `
                <div style="font-family:Arial,sans-serif;color:#222;max-width:600px;margin:auto;">
                  <h2 style="color:#176B3A;">${emailHeading}</h2>
                  ${emailContent}
                  <hr style="border:none;border-top:1px solid #ddd;margin-top:24px;">
                  <p style="font-size:12px;color:#777;">
                    GAM Assurance — Notification automatique de votre espace client.
                  </p>
                </div>
              `,
            },
          ],
        }),
      }
    )

    const mailjetResult = await mailjetResponse.json()

    if (
      !mailjetResponse.ok ||
      mailjetResult.Messages?.[0]?.Status !== 'success'
    ) {
      console.error('Mailjet notification error:', mailjetResult)
      return NextResponse.json({ error: m.sendFail }, { status: 502 })
    }

    return NextResponse.json({ success: true, message: m.ok })
  } catch (error) {
    console.error('Staff notification error:', error)
    return NextResponse.json({ error: m.internal }, { status: 500 })
  }
}
