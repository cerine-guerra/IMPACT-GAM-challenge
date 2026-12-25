
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  try {
    // 1. Verify the user is authenticated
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

    // 2. Read Mailjet credentials on the server
    const apiKey = process.env.MAILJET_API_KEY
    const secretKey = process.env.MAILJET_SECRET_KEY
    const fromEmail = process.env.MAILJET_FROM_EMAIL
    const fromName = process.env.MAILJET_FROM_NAME || 'Impact GAM'
    const toEmail = process.env.MAILJET_TEST_TO_EMAIL

    if (!apiKey || !secretKey || !fromEmail || !toEmail) {
      return NextResponse.json(
        { error: 'Mailjet environment variables are incomplete.' },
        { status: 500 }
      )
    }

    // 3. Send a test email through Mailjet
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
              To: [
                {
                  Email: toEmail,
                  Name: 'Impact GAM Test',
                },
              ],
              Subject: 'Impact GAM - Email integration test',
              TextPart:
                'Congratulations! Your Mailjet integration is working.',
              HTMLPart: `
                <div style="font-family: Arial, sans-serif; padding: 24px;">
                  <h2 style="color: #176B3A;">Impact GAM</h2>
                  <p>Your Mailjet integration is working successfully.</p>
                  <p>This is a test email from your Impact GAM application.</p>
                </div>
              `,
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
      console.error('Mailjet sending error:', result)

      return NextResponse.json(
        { error: 'Mailjet could not send the test email.' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Test email accepted by Mailjet.',
    })
  } catch (error) {
    console.error('Test email endpoint error:', error)

    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 }
    )
  }
}