import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  checkRateLimit,
  verifySameOrigin,
} from '@/lib/api-security'
import {
  computeDamageTriage,
  type CnnInferenceResult,
} from '@/lib/damage-triage'

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) {
    return NextResponse.json({ error: 'Staff access required' }, { status: 403 })
  }

  const rl = checkRateLimit(`ai-damage:${user.id}`, 20, 60_000)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many AI assessment requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  const aiServiceUrl = process.env.AI_SERVICE_URL?.trim().replace(/\/$/, '')
  const aiServiceSecret = process.env.AI_SERVICE_SECRET?.trim()

  if (!aiServiceUrl) {
    return NextResponse.json(
      {
        error:
          'AI_SERVICE_URL is not configured yet. Deploy ml/hf_space to Hugging Face Spaces and add AI_SERVICE_URL + AI_SERVICE_SECRET in Vercel.',
        code: 'AI_SERVICE_NOT_CONFIGURED',
      },
      { status: 503 }
    )
  }

  let body: { declarationId?: string; documentId?: string }
  try {
    body = (await request.json()) as {
      declarationId?: string
      documentId?: string
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const declarationId = body.declarationId?.trim()
  const documentId = body.documentId?.trim()

  if (!declarationId || !documentId) {
    return NextResponse.json(
      { error: 'declarationId and documentId are required' },
      { status: 400 }
    )
  }

  try {
    const admin = createAdminClient()

    // Fetch document metadata & linked policy pack securely on server
    const { data: docRow, error: docErr } = await admin
      .from('pre_declaration_documents')
      .select('id, declaration_id, storage_path, file_name, mime_type')
      .eq('id', documentId)
      .eq('declaration_id', declarationId)
      .maybeSingle()

    if (docErr || !docRow) {
      return NextResponse.json(
        { error: 'Pre-declaration image document not found' },
        { status: 404 }
      )
    }

    if (!ALLOWED_IMAGE_MIME.has((docRow.mime_type || '').toLowerCase())) {
      return NextResponse.json(
        {
          error:
            'Only image files (JPG, PNG, WEBP) can be analyzed by the vehicle damage CNN.',
          code: 'UNSUPPORTED_FILE_TYPE',
        },
        { status: 400 }
      )
    }

    const { data: declRow } = await admin
      .from('pre_declarations')
      .select('id, policy_id, policies(insurance_pack)')
      .eq('id', declarationId)
      .maybeSingle()

    const policyRel = declRow?.policies as
      | { insurance_pack?: string | null }
      | { insurance_pack?: string | null }[]
      | null
    const insurancePack = Array.isArray(policyRel)
      ? policyRel[0]?.insurance_pack
      : policyRel?.insurance_pack

    // Download private image bytes server-side (bucket stays 100% private)
    const { data: fileBlob, error: dlErr } = await admin.storage
      .from('pre-declaration-documents')
      .download(docRow.storage_path)

    if (dlErr || !fileBlob) {
      return NextResponse.json(
        { error: 'Unable to download image from private storage' },
        { status: 500 }
      )
    }

    // Forward image bytes in memory to the stateless Hugging Face ONNX Space
    const form = new FormData()
    form.append(
      'file',
      new Blob([await fileBlob.arrayBuffer()], {
        type: docRow.mime_type || 'image/jpeg',
      }),
      docRow.file_name || 'accident.jpg'
    )

    const headers: Record<string, string> = {}
    if (aiServiceSecret) {
      headers.Authorization = `Bearer ${aiServiceSecret}`
    }

    const aiRes = await fetch(`${aiServiceUrl}/analyze`, {
      method: 'POST',
      headers,
      body: form,
      signal: AbortSignal.timeout(45_000),
    })

    if (!aiRes.ok) {
      const detail = await aiRes.text().catch(() => '')
      console.error('HF Space inference error:', aiRes.status, detail)
      return NextResponse.json(
        {
          error:
            aiRes.status === 503
              ? 'AI model is waking up or not uploaded yet. Please retry in 15 seconds.'
              : `AI inference service error (HTTP ${aiRes.status}).`,
        },
        { status: 502 }
      )
    }

    const inference = (await aiRes.json()) as CnnInferenceResult

    // Run separate deterministic DZD pricing, priority score & Algerian SLA calculator
    const triage = computeDamageTriage(inference, { insurancePack })

    // Persist assessment via staff-only SECURITY DEFINER RPC
    const { data: saved, error: saveErr } = await supabase.rpc(
      'staff_save_pre_declaration_ai_assessment',
      {
        p_declaration_id: declarationId,
        p_document_id: documentId,
        p_model_version: inference.model_version || 'impact-gam-severity-v1',
        p_severity_level: triage.severity_level,
        p_confidence: triage.confidence,
        p_probabilities: inference.probabilities || {},
        p_detections: inference.detections || [],
        p_affected_area_pct: inference.affected_area_pct ?? 0,
        p_image_quality_ok: inference.image_quality_ok ?? true,
        p_quality_warnings: inference.quality_warnings || [],
        p_estimated_refund_min_dzd: triage.estimated_refund_min_dzd,
        p_estimated_refund_max_dzd: triage.estimated_refund_max_dzd,
        p_tariff_version: triage.tariff_version,
        p_priority_level: triage.priority_level,
        p_priority_score: triage.priority_score,
        p_recommended_sla_hours: triage.recommended_sla_hours,
        p_suggested_engineer_date: triage.suggested_engineer_date,
      }
    )

    if (saveErr) {
      console.error('Failed to save AI assessment:', saveErr.message)
      return NextResponse.json({ error: saveErr.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      assessment: saved,
      inference_ms: inference.inference_ms ?? null,
    })
  } catch (err) {
    console.error('AI damage assessment error:', err)
    return NextResponse.json(
      { error: 'Internal server error during AI damage assessment' },
      { status: 500 }
    )
  }
}
