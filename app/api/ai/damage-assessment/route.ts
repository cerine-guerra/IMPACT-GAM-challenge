import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkRateLimit, verifySameOrigin } from '@/lib/api-security'
import {
  aggregateMultiAngleInference,
  computeDamageTriage,
  type CnnInferenceResult,
} from '@/lib/damage-triage'
import { runLocalOnnxDamageInference } from '@/lib/onnx-damage-inference'

export const maxDuration = 60

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

const MAX_MULTI_ANGLE_PHOTOS = 6

type DocRow = {
  id: string
  declaration_id: string
  storage_path: string
  file_name: string
  mime_type: string
}

async function inferSinglePhoto(
  imageBuffer: Buffer,
  doc: DocRow
): Promise<CnnInferenceResult> {
  const useExternalSpace = process.env.AI_USE_EXTERNAL_SPACE === 'true'
  const aiServiceUrl = process.env.AI_SERVICE_URL?.trim().replace(/\/$/, '')
  const aiServiceSecret = process.env.AI_SERVICE_SECRET?.trim()

  if (useExternalSpace && aiServiceUrl) {
    const form = new FormData()
    form.append(
      'file',
      new Blob([new Uint8Array(imageBuffer)], {
        type: doc.mime_type || 'image/jpeg',
      }),
      doc.file_name || 'accident.jpg'
    )
    const headers: Record<string, string> = {}
    if (aiServiceSecret) headers.Authorization = `Bearer ${aiServiceSecret}`
    const aiRes = await fetch(`${aiServiceUrl}/analyze`, {
      method: 'POST',
      headers,
      body: form,
      signal: AbortSignal.timeout(45_000),
    })
    if (!aiRes.ok) {
      throw new Error(`External AI service error (HTTP ${aiRes.status})`)
    }
    return (await aiRes.json()) as CnnInferenceResult
  }

  return runLocalOnnxDamageInference(imageBuffer)
}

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

  let body: {
    declarationId?: string
    documentId?: string
    analyzeAll?: boolean
  }
  try {
    body = (await request.json()) as {
      declarationId?: string
      documentId?: string
      analyzeAll?: boolean
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const declarationId = body.declarationId?.trim()
  const documentId = body.documentId?.trim()
  const analyzeAll = Boolean(body.analyzeAll)

  if (!declarationId || (!analyzeAll && !documentId)) {
    return NextResponse.json(
      { error: 'declarationId and either documentId or analyzeAll=true are required' },
      { status: 400 }
    )
  }

  try {
    const admin = createAdminClient()

    let targetDocs: DocRow[] = []

    if (analyzeAll) {
      const { data: rows, error: rowsErr } = await admin
        .from('pre_declaration_documents')
        .select('id, declaration_id, storage_path, file_name, mime_type')
        .eq('declaration_id', declarationId)
        .order('created_at', { ascending: false })

      if (rowsErr) {
        return NextResponse.json({ error: rowsErr.message }, { status: 500 })
      }
      targetDocs = ((rows || []) as DocRow[])
        .filter((d) => ALLOWED_IMAGE_MIME.has((d.mime_type || '').toLowerCase()))
        .slice(0, MAX_MULTI_ANGLE_PHOTOS)
    } else if (documentId) {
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
      targetDocs = [docRow as DocRow]
    }

    if (targetDocs.length === 0) {
      return NextResponse.json(
        {
          error:
            'No image photos (JPG, PNG, WEBP) found for this claim to analyze.',
          code: 'NO_IMAGES_FOUND',
        },
        { status: 400 }
      )
    }

    const { data: declRow } = await admin
      .from('pre_declarations')
      .select('id, policy_id, policies(insurance_pack, vehicle_make)')
      .eq('id', declarationId)
      .maybeSingle()

    const policyRel = declRow?.policies as
      | { insurance_pack?: string | null; vehicle_make?: string | null }
      | { insurance_pack?: string | null; vehicle_make?: string | null }[]
      | null
    const policyInfo = Array.isArray(policyRel) ? policyRel[0] : policyRel
    const insurancePack = policyInfo?.insurance_pack
    const vehicleMake = policyInfo?.vehicle_make

    // Run ONNX inference across every selected angle sequentially to keep Vercel RAM flat
    const angleResults: {
      documentId: string
      fileName: string
      inference: CnnInferenceResult
    }[] = []

    for (const doc of targetDocs) {
      const { data: fileBlob, error: dlErr } = await admin.storage
        .from('pre-declaration-documents')
        .download(doc.storage_path)

      if (dlErr || !fileBlob) {
        console.error('Failed to download angle photo:', doc.id, dlErr?.message)
        continue
      }

      const imageBuffer = Buffer.from(await fileBlob.arrayBuffer())
      const inference = await inferSinglePhoto(imageBuffer, doc)
      angleResults.push({
        documentId: doc.id,
        fileName: doc.file_name,
        inference,
      })
    }

    if (angleResults.length === 0) {
      return NextResponse.json(
        { error: 'Unable to download any image photo from private storage' },
        { status: 500 }
      )
    }

    const { primaryDocumentId, fusedInference } =
      aggregateMultiAngleInference(angleResults)

    // Run separate deterministic Algerian repair + GAM coverage/ceiling & SLA calculator
    const triage = computeDamageTriage(fusedInference, {
      insurancePack,
      vehicleMake,
    })

    // Persist multi-angle, driveability & pricing breakdown metadata inside probabilities JSON (zero schema break)
    const storedProbabilities = {
      ...fusedInference.probabilities,
      _angles_analyzed: fusedInference.angles_analyzed ?? 1,
      _angle_summaries: fusedInference.angle_summaries ?? [],
      _driveability_status: triage.driveability_status,
      _immobilizing_reasons: triage.immobilizing_reasons,
      _pricing_breakdown: triage.pricing_breakdown,
    }

    const { data: saved, error: saveErr } = await supabase.rpc(
      'staff_save_pre_declaration_ai_assessment',
      {
        p_declaration_id: declarationId,
        p_document_id: primaryDocumentId,
        p_model_version:
          fusedInference.model_version || 'impact-gam-severity-v1',
        p_severity_level: triage.severity_level,
        p_confidence: triage.confidence,
        p_probabilities: storedProbabilities,
        p_detections: fusedInference.detections || [],
        p_affected_area_pct: fusedInference.affected_area_pct ?? 0,
        p_image_quality_ok: fusedInference.image_quality_ok ?? true,
        p_quality_warnings: fusedInference.quality_warnings || [],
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
      angles_analyzed: fusedInference.angles_analyzed ?? 1,
      assessment: saved,
      inference_ms: fusedInference.inference_ms ?? null,
    })
  } catch (err) {
    console.error('AI damage assessment error:', err)
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Internal server error during AI damage assessment',
      },
      { status: 500 }
    )
  }
}
