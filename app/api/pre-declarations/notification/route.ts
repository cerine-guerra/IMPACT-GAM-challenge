
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }

    return entities[char]
  })
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate the user
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      )
    }

    // 2. Read the declaration reference
    const body = await request.json()
    const declarationId = body.declarationId

    if (
      typeof declarationId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        declarationId
      )
    ) {
      return NextResponse.json(
        { error: 'Invalid declaration reference.' },
        { status: 400 }
      )
    }

    // 3. Retrieve only declarations belonging to this user
    const { data: declarations, error: declarationError } =
      await supabase.rpc('get_my_pre_declarations')

    if (declarationError) {
      console.error('Declaration retrieval error:', declarationError)

      return NextResponse.json(
        { error: 'Could not retrieve the declaration.' },
        { status: 500 }
      )
    }

    const declaration = declarations?.find(
      (item: { declaration_id: string }) =>
        item.declaration_id === declarationId
    )

    if (!declaration) {
      return NextResponse.json(
        { error: 'Declaration not found.' },
        { status: 404 }
      )
    }

    // 4. Retrieve the authenticated customer's name
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'Could not retrieve customer information.' },
        { status: 500 }
      )
    }

    // 5. Read Mailjet configuration
    const apiKey = process.env.MAILJET_API_KEY
    const secretKey = process.env.MAILJET_SECRET_KEY
    const fromEmail = process.env.MAILJET_FROM_EMAIL
    const fromName = process.env.MAILJET_FROM_NAME || 'Impact GAM'
    const toEmail = process.env.MAILJET_TEST_TO_EMAIL

    if (!apiKey || !secretKey || !fromEmail || !toEmail) {
      return NextResponse.json(
        { error: 'Mailjet configuration is incomplete.' },
        { status: 500 }
      )
    }

    // 6. Prepare the email
    const fullName = `${profile.first_name} ${profile.last_name}`
    const comments = declaration.comments || 'Aucun commentaire'
    const agency = declaration.agency_name || 'Non renseignée'

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 650px; margin: auto; color: #26352b;">
        <div style="background: #176B3A; padding: 24px; color: white;">
          <h2 style="margin: 0;">Impact GAM</h2>
          <p style="margin-bottom: 0;">Notification de pré-déclaration</p>
        </div>

        <div style="padding: 24px; border: 1px solid #e0e8e0;">
          <p>Une nouvelle pré-déclaration de sinistre a été enregistrée.</p>

          <h3 style="color: #176B3A;">Informations du client</h3>
          <p><strong>Nom :</strong> ${escapeHtml(fullName)}</p>
          <p><strong>Police :</strong> ${escapeHtml(declaration.policy_number)}</p>

          <h3 style="color: #176B3A;">Informations du sinistre</h3>
          <p><strong>Référence :</strong> ${escapeHtml(declaration.declaration_id)}</p>
          <p><strong>Date :</strong> ${escapeHtml(declaration.incident_date)}</p>
          <p><strong>Lieu :</strong> ${escapeHtml(declaration.incident_location)}</p>
          <p><strong>Agence :</strong> ${escapeHtml(agency)}</p>
          <p><strong>Commentaires :</strong> ${escapeHtml(comments)}</p>

          <hr style="border: 0; border-top: 1px solid #e0e8e0; margin: 24px 0;" />

          <p style="color: #a33; font-weight: bold;">
            Cette pré-déclaration ne constitue pas une déclaration officielle de sinistre.
          </p>
        </div>
      </div>
    `

    const textPart = `
Nouvelle pré-déclaration de sinistre - Impact GAM

Client : ${fullName}
Police : ${declaration.policy_number}
Référence : ${declaration.declaration_id}
Date du sinistre : ${declaration.incident_date}
Lieu : ${declaration.incident_location}
Agence : ${agency}
Commentaires : ${comments}

Cette pré-déclaration ne constitue pas une déclaration officielle de sinistre.
    `

    // 7. Send through Mailjet
    const credentials = Buffer.from(
      `${apiKey}:${secretKey}`
    ).toString('base64')

    const mailjetResponse = await fetch(
      'https://api.mailjet.com/v3.1/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          Messages: [
            {
              From: {
                Email: fromEmail,
                Name: fromName,
              },
              To: [{ Email: toEmail }],
              Subject: `Impact GAM - Pré-déclaration ${declaration.declaration_id}`,
              TextPart: textPart,
              HTMLPart: html,
            },
          ],
        }),
      }
    )

    const result = await mailjetResponse.json()

    if (
      !mailjetResponse.ok ||
      result?.Messages?.[0]?.Status !== 'success'
    ) {
      console.error('Mailjet error:', result)

      return NextResponse.json(
        { error: 'The declaration was saved, but the email could not be sent.' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Pre-declaration notification accepted by Mailjet.',
      declarationId,
    })
  } catch (error) {
    console.error('Pre-declaration notification error:', error)

    return NextResponse.json(
      { error: 'An unexpected error occurred while sending the notification.' },
      { status: 500 }
    )
  }
}
