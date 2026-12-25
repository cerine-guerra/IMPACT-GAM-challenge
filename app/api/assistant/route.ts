import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { answerGamAssistantQuestion } from '@/lib/gam-data'
import { normalizeLocale, type Locale } from '@/lib/translations'
import { checkRateLimit, verifySameOrigin } from '@/lib/api-security'

const API_MESSAGES: Record<
  Locale,
  { authRequired: string; invalidLength: string; internalError: string }
> = {
  fr: {
    authRequired: 'Authentification requise.',
    invalidLength: 'Veuillez saisir une question entre 2 et 500 caractères.',
    internalError: 'Erreur interne de l’assistant.',
  },
  en: {
    authRequired: 'Authentication required.',
    invalidLength: 'Please enter a question between 2 and 500 characters.',
    internalError: 'Internal assistant error.',
  },
  ar: {
    authRequired: 'المصادقة مطلوبة.',
    invalidLength: 'يرجى إدخال سؤال يتراوح طوله بين حرفين و500 حرف.',
    internalError: 'حدث خطأ داخلي في المساعد.',
  },
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const cookieLocale = normalizeLocale(cookieStore.get('impact-gam-lang')?.value)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: API_MESSAGES[cookieLocale].authRequired }, { status: 403 })
  }

  try {
    const body = await request.json().catch(() => null)
    const locale = normalizeLocale(body?.locale || cookieLocale)
    const msg = API_MESSAGES[locale]

    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: msg.authRequired }, { status: 401 })
    }

    const rl = checkRateLimit(`assistant:${user.id}`, 30, 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            locale === 'ar'
              ? 'تم تجاوز الحد المسموح من الطلبات. يرجى الانتظار دقيقة.'
              : locale === 'en'
                ? 'Rate limit exceeded. Please wait a moment.'
                : 'Trop de requêtes. Veuillez patienter un instant.',
        },
        { status: 429 }
      )
    }

    const question = body?.question

    if (
      typeof question !== 'string' ||
      question.trim().length < 2 ||
      question.trim().length > 500
    ) {
      return NextResponse.json({ error: msg.invalidLength }, { status: 400 })
    }

    const result = answerGamAssistantQuestion(question.trim(), locale)

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error('Assistant GAM error:', error)
    return NextResponse.json(
      { error: API_MESSAGES[cookieLocale].internalError },
      { status: 500 }
    )
  }
}
