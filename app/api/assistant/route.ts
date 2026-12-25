import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { answerGamAssistantQuestion } from '@/lib/gam-data'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentification requise.' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => null)
    const question = body?.question

    if (
      typeof question !== 'string' ||
      question.trim().length < 2 ||
      question.trim().length > 500
    ) {
      return NextResponse.json(
        { error: 'Veuillez saisir une question entre 2 et 500 caractères.' },
        { status: 400 }
      )
    }

    const result = answerGamAssistantQuestion(question.trim())

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error('Assistant GAM error:', error)
    return NextResponse.json(
      { error: 'Erreur interne de l’assistant.' },
      { status: 500 }
    )
  }
}
