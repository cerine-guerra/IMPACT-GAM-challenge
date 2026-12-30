/**
 * Decoupled Deterministic Pricing Approximation, Multi-Angle Fusion,
 * Triage Priority & Engineer SLA Engine.
 *
 * Kept strictly separate from the CNN neural network weights so GAM Assurance can swap
 * in official Algerian repair/indemnity tariffs at any time without retraining models.
 *
 * All DZD amounts are ADVISORY DEMO ESTIMATES ONLY (subject to GAM expert inspection).
 */

export type DamageSeverity =
  | 'no_damage'
  | 'minor'
  | 'moderate'
  | 'severe'
  | 'manual_review'

export type PriorityLevel =
  | 'urgent'
  | 'high'
  | 'normal'
  | 'low'
  | 'manual_review'

export type DriveabilityStatus = 'immobilized' | 'restricted' | 'driveable'

export type DamageDetection = {
  label:
    | 'dent'
    | 'scratch'
    | 'crack'
    | 'shattered_glass'
    | 'broken_lamp'
    | 'flat_tire'
    | string
  confidence: number
  bbox_norm: [number, number, number, number] // [x1, y1, x2, y2] in [0, 1]
}

export type AngleSummary = {
  document_id: string
  file_name: string
  severity: 'no_damage' | 'minor' | 'moderate' | 'severe'
  confidence: number
  detections_count: number
  affected_area_pct: number
}

export type CnnInferenceResult = {
  model_version: string
  severity: 'no_damage' | 'minor' | 'moderate' | 'severe'
  confidence: number
  probabilities: Record<string, number>
  detections: DamageDetection[]
  affected_area_pct: number
  image_quality_ok: boolean
  quality_warnings: string[]
  inference_ms?: number
  // Optional multi-angle metadata when fused across multiple uploaded photos
  angles_analyzed?: number
  angle_summaries?: AngleSummary[]
  combined_part_labels?: string[]
}

export type DamageTriageResult = {
  severity_level: DamageSeverity
  confidence: number
  estimated_refund_min_dzd: number | null
  estimated_refund_max_dzd: number | null
  tariff_version: string
  priority_level: PriorityLevel
  priority_score: number // 0..100 (higher = faster attention)
  recommended_sla_hours: number
  suggested_engineer_date: string // YYYY-MM-DD (Africa/Algiers working day, skipping Fri/Sat)
  requires_manual_review: boolean
  driveability_status: DriveabilityStatus
  immobilizing_reasons: string[]
}

const SEVERITY_RANK: Record<'no_damage' | 'minor' | 'moderate' | 'severe', number> = {
  no_damage: 0,
  minor: 1,
  moderate: 2,
  severe: 3,
}

/**
 * Editable GAM Demo Tariff Table (Algerian Dinars - DZD).
 * Uses realistic Algerian workshop midpoints + tight +/-15% to +/-20% spread
 * instead of wide arbitrary min/max gaps.
 */
export const GAM_DEMO_TARIFF_V1 = {
  version: 'gam-demo-tariff-v2',
  lowConfidenceThreshold: 0.65,
  // Realistic Algerian bodywork/repair baseline midpoints (DZD)
  baseMidpointDzd: {
    no_damage: 0,
    minor: 30000,
    moderate: 115000,
    severe: 340000,
  },
  // Itemized part repair/replacement add-ons (DZD per distinct detected component, capped)
  componentAddonDzd: {
    scratch: 8000,
    dent: 16000,
    crack: 18000,
    flat_tire: 15000,
    broken_lamp: 24000,
    shattered_glass: 38000,
  } as Record<string, number>,
  // Priority score & SLA working days (Algeria weekend = Friday & Saturday)
  slaPolicy: {
    severe: { priority: 'urgent' as PriorityLevel, baseScore: 92, slaHours: 24, workingDays: 1 },
    moderate: { priority: 'high' as PriorityLevel, baseScore: 70, slaHours: 72, workingDays: 3 },
    minor: { priority: 'normal' as PriorityLevel, baseScore: 42, slaHours: 120, workingDays: 5 },
    no_damage: { priority: 'low' as PriorityLevel, baseScore: 15, slaHours: 144, workingDays: 6 },
    manual_review: { priority: 'manual_review' as PriorityLevel, baseScore: 58, slaHours: 72, workingDays: 2 },
  },
} as const

/**
 * Pack coverage multiplier (indicative refund factor by GAM policy tier).
 */
export function getPolicyPackMultiplier(insurancePack?: string | null): number {
  const normalized = (insurancePack || '').toLowerCase()
  if (normalized.includes('tous risques') || normalized.includes('all risks') || normalized.includes('gold')) {
    return 1.0
  }
  if (normalized.includes('collision') || normalized.includes('confort') || normalized.includes('silver')) {
    return 0.85
  }
  if (normalized.includes('tiers') || normalized.includes('rc') || normalized.includes('basique')) {
    return 0.7
  }
  return 0.9
}

/**
 * Adds N Algerian working days (skipping Friday = 5 and Saturday = 6)
 * starting from the current date in Africa/Algiers (or a provided reference date).
 */
export function addAlgerianWorkingDays(
  workingDays: number,
  referenceDate: Date = new Date()
): string {
  const algiersStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(referenceDate)

  const [y, m, d] = algiersStr.split('-').map(Number)
  const cursor = new Date(Date.UTC(y, m - 1, d))

  let remaining = Math.max(1, Math.round(workingDays))
  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    const dow = cursor.getUTCDay() // 0=Sun, 5=Fri, 6=Sat
    if (dow !== 5 && dow !== 6) {
      remaining -= 1
    }
  }

  return cursor.toISOString().slice(0, 10)
}

function roundToNearest5000(amount: number): number {
  if (amount <= 0) return 0
  return Math.round(amount / 5000) * 5000
}

/**
 * Effective severity of a single angle (accounting for high-impact CarDD detections).
 */
function resolveAngleEffectiveSeverity(
  inf: CnnInferenceResult
): 'no_damage' | 'minor' | 'moderate' | 'severe' {
  let sev = inf.severity
  const dets = Array.isArray(inf.detections) ? inf.detections : []
  const area = Math.max(0, Math.min(100, Number(inf.affected_area_pct) || 0))

  const hasHighImpactPart = dets.some(
    (d) =>
      (d.label === 'shattered_glass' || d.label === 'broken_lamp') &&
      d.confidence >= 0.4
  )

  if (sev === 'no_damage' && dets.length > 0) {
    sev = hasHighImpactPart ? 'moderate' : 'minor'
  } else if (sev === 'minor' && hasHighImpactPart && (area >= 8 || dets.length >= 2)) {
    sev = 'moderate'
  } else if (sev === 'moderate' && hasHighImpactPart && area >= 40 && dets.length >= 4) {
    sev = 'severe'
  }
  return sev
}

/**
 * Multi-angle AI fusion: combines predictions from multiple accident photos
 * (front, rear, side, close-up) into a single higher-accuracy claim decision.
 *
 * - Picks the worst damage severity observed across all angles (a clean rear view
 *   never hides a severe front collision).
 * - Selects the highest-impact angle as primaryDocumentId for the visual box overlay.
 * - Aggregates distinct damaged components across angles for tighter pricing & triage.
 */
export function aggregateMultiAngleInference(
  angleResults: {
    documentId: string
    fileName: string
    inference: CnnInferenceResult
  }[]
): {
  primaryDocumentId: string
  fusedInference: CnnInferenceResult
} {
  if (angleResults.length === 0) {
    throw new Error('At least one photo inference is required')
  }

  if (angleResults.length === 1) {
    const only = angleResults[0]
    const eff = resolveAngleEffectiveSeverity(only.inference)
    return {
      primaryDocumentId: only.documentId,
      fusedInference: {
        ...only.inference,
        angles_analyzed: 1,
        angle_summaries: [
          {
            document_id: only.documentId,
            file_name: only.fileName,
            severity: eff,
            confidence: only.inference.confidence,
            detections_count: only.inference.detections.length,
            affected_area_pct: only.inference.affected_area_pct,
          },
        ],
        combined_part_labels: only.inference.detections.map((d) => d.label),
      },
    }
  }

  // Score each angle to find the primary (most severe / most damaged) angle
  const scored = angleResults.map((item) => {
    const effSev = resolveAngleEffectiveSeverity(item.inference)
    const rank = SEVERITY_RANK[effSev]
    const score =
      rank * 1000 +
      item.inference.affected_area_pct * 5 +
      item.inference.detections.length * 10 +
      item.inference.confidence * 20
    return { ...item, effSev, rank, score }
  })

  scored.sort((a, b) => b.score - a.score)
  const primary = scored[0]

  // Combine part labels across all angles (capped per class to avoid counting the same corner twice)
  const labelCounts = new Map<string, number>()
  for (const item of scored) {
    for (const det of item.inference.detections) {
      const prev = labelCounts.get(det.label) || 0
      // Cap each damage type at 2 across angles to avoid double-counting overlapping views
      if (prev < 2) {
        labelCounts.set(det.label, prev + 1)
      }
    }
  }
  const combinedPartLabels: string[] = []
  for (const [label, count] of labelCounts.entries()) {
    for (let i = 0; i < count; i++) combinedPartLabels.push(label)
  }

  // Any good-quality angle satisfies image quality for multi-angle triage
  const anyQualityOk = scored.some((s) => s.inference.image_quality_ok)
  const maxAreaPct = Math.max(...scored.map((s) => s.inference.affected_area_pct))
  const totalInferenceMs = scored.reduce(
    (sum, s) => sum + (s.inference.inference_ms || 0),
    0
  )

  // If 2+ angles corroborate moderate/severe damage, give a small confidence boost (capped at 0.98)
  const corroboratingAngles = scored.filter((s) => s.rank >= Math.max(1, primary.rank - 1)).length
  const fusedConfidence = Math.min(
    0.98,
    Number(
      (primary.inference.confidence + (corroboratingAngles >= 2 ? 0.04 : 0)).toFixed(4)
    )
  )

  const angleSummaries: AngleSummary[] = scored.map((s) => ({
    document_id: s.documentId,
    file_name: s.fileName,
    severity: s.effSev,
    confidence: s.inference.confidence,
    detections_count: s.inference.detections.length,
    affected_area_pct: s.inference.affected_area_pct,
  }))

  return {
    primaryDocumentId: primary.documentId,
    fusedInference: {
      model_version: primary.inference.model_version,
      severity: primary.effSev,
      confidence: fusedConfidence,
      probabilities: {
        ...primary.inference.probabilities,
        _angles_analyzed: scored.length,
      },
      // Keep the primary angle's bounding boxes so SVG overlays align 1:1 on the primary photo
      detections: primary.inference.detections,
      affected_area_pct: Number(maxAreaPct.toFixed(2)),
      image_quality_ok: anyQualityOk,
      quality_warnings: anyQualityOk ? [] : primary.inference.quality_warnings,
      inference_ms: totalInferenceMs,
      angles_analyzed: scored.length,
      angle_summaries: angleSummaries,
      combined_part_labels: combinedPartLabels,
    },
  }
}

/**
 * Safety & Driveability Prioritization Rule:
 * - Immobilizing damages (shattered windshield/glass, flat/missing wheel, or severe structural crash)
 *   make the car unsafe or impossible to drive -> automatic URGENT priority (24h / 1 working day).
 * - Safety-restricted damages (broken headlight/tail lamp) -> minimum HIGH priority (48h / 2 working days).
 * - Cosmetic / driveable damages (scratches, light dents, surface cracks) -> vehicle remains driveable,
 *   routed to standard SLA so GAM engineers attend immobilized cars first.
 */
export function assessDriveability(
  effectiveSeverity: 'no_damage' | 'minor' | 'moderate' | 'severe',
  detections: DamageDetection[],
  partLabels: string[]
): { status: DriveabilityStatus; reasons: string[] } {
  const reasons = new Set<string>()

  const hasConfident = (label: string, minConf: number) =>
    detections.some((d) => d.label === label && d.confidence >= minConf) ||
    partLabels.includes(label)

  if (effectiveSeverity === 'severe') {
    reasons.add('severe_structural_damage')
  }
  if (hasConfident('shattered_glass', 0.35)) {
    reasons.add('shattered_glass')
  }
  if (hasConfident('flat_tire', 0.35)) {
    reasons.add('flat_tire')
  }

  if (reasons.size > 0) {
    return { status: 'immobilized', reasons: Array.from(reasons) }
  }

  if (hasConfident('broken_lamp', 0.35)) {
    return { status: 'restricted', reasons: ['broken_lamp'] }
  }

  return { status: 'driveable', reasons: [] }
}

/**
 * Core separate function: maps CNN inference output (single or multi-angle) + policy pack
 * into a TIGHT indicative DZD refund range (+/-14% to +/-18%), driveability-weighted priority score,
 * and earliest GAM engineer date.
 */
export function computeDamageTriage(
  inference: CnnInferenceResult,
  options?: { insurancePack?: string | null; referenceDate?: Date }
): DamageTriageResult {
  const confidence = Math.max(0, Math.min(1, Number(inference.confidence) || 0))
  const detections = Array.isArray(inference.detections) ? inference.detections : []
  const partLabels =
    inference.combined_part_labels && inference.combined_part_labels.length > 0
      ? inference.combined_part_labels
      : detections.map((d) => d.label)
  const affectedArea = Math.max(0, Math.min(100, Number(inference.affected_area_pct) || 0))

  // Safety Gate: Low confidence or unusable photo quality -> flag Manual Review
  const lowConfidence = confidence < GAM_DEMO_TARIFF_V1.lowConfidenceThreshold
  const severeQualityIssue =
    !inference.image_quality_ok &&
    (inference.quality_warnings || []).some((w) =>
      ['low_resolution', 'too_dark', 'overexposed'].includes(w)
    )

  if (lowConfidence || severeQualityIssue) {
    const sla = GAM_DEMO_TARIFF_V1.slaPolicy.manual_review
    return {
      severity_level: 'manual_review',
      confidence: Number(confidence.toFixed(4)),
      estimated_refund_min_dzd: null,
      estimated_refund_max_dzd: null,
      tariff_version: GAM_DEMO_TARIFF_V1.version,
      priority_level: sla.priority,
      priority_score: sla.baseScore,
      recommended_sla_hours: sla.slaHours,
      suggested_engineer_date: addAlgerianWorkingDays(
        sla.workingDays,
        options?.referenceDate
      ),
      requires_manual_review: true,
      driveability_status: 'restricted',
      immobilizing_reasons: ['manual_review'],
    }
  }

  const effectiveSeverity = resolveAngleEffectiveSeverity(inference)
  const driveability = assessDriveability(effectiveSeverity, detections, partLabels)
  const baseMid = GAM_DEMO_TARIFF_V1.baseMidpointDzd[effectiveSeverity]
  const baseSla = GAM_DEMO_TARIFF_V1.slaPolicy[effectiveSeverity]
  const packFactor = getPolicyPackMultiplier(options?.insurancePack)

  // Itemized additive adjustment from detected parts (capped at 5 parts)
  let partAddon = 0
  for (const label of partLabels.slice(0, 5)) {
    partAddon += GAM_DEMO_TARIFF_V1.componentAddonDzd[label] ?? 10000
  }

  // Smooth surface-area factor (0.95x to 1.22x)
  const areaFactor =
    effectiveSeverity === 'no_damage'
      ? 1.0
      : 0.95 + Math.min(0.27, (affectedArea / 100) * 0.65)

  let estMin: number | null = 0
  let estMax: number | null = 0

  if (effectiveSeverity !== 'no_damage') {
    const midpoint = (baseMid + partAddon * 0.65) * packFactor * areaFactor
    const multiAngle = (inference.angles_analyzed || 1) >= 2
    const spread = confidence >= 0.85 || multiAngle ? 0.14 : 0.18
    estMin = Math.max(10000, roundToNearest5000(midpoint * (1 - spread)))
    estMax = Math.max(estMin + 10000, roundToNearest5000(midpoint * (1 + spread)))
  }

  // Driveability-first prioritization:
  // Immobilized cars (shattered glass, flat/missing wheel, severe structural damage) ALWAYS jump to URGENT (24h / 1 working day)
  let priorityLevel: PriorityLevel = baseSla.priority
  let slaHours: number = baseSla.slaHours
  let workingDays: number = baseSla.workingDays
  let priorityScore: number = baseSla.baseScore

  if (driveability.status === 'immobilized') {
    priorityLevel = 'urgent'
    slaHours = 24
    workingDays = 1
    priorityScore = Math.min(
      100,
      Math.round(
        (effectiveSeverity === 'severe' ? 94 : 90) +
          Math.min(4, driveability.reasons.length * 2) +
          confidence * 2
      )
    )
  } else if (driveability.status === 'restricted') {
    // Broken lamp -> safety hazard at night -> HIGH priority (48h / 2 working days)
    priorityLevel = 'high'
    slaHours = 48
    workingDays = 2
    priorityScore = Math.min(86, Math.round(78 + Math.min(6, partLabels.length * 2)))
  } else if (effectiveSeverity === 'moderate') {
    priorityScore = Math.min(76, Math.round(66 + Math.min(8, partLabels.length * 2)))
  } else if (effectiveSeverity === 'minor') {
    // Purely driveable cosmetic damage (scratch / small dent) -> lower priority so immobilized cars come first
    priorityLevel = 'normal'
    slaHours = 120
    workingDays = 5
    priorityScore = Math.min(48, Math.round(36 + Math.min(8, partLabels.length * 2)))
  }

  return {
    severity_level: effectiveSeverity,
    confidence: Number(confidence.toFixed(4)),
    estimated_refund_min_dzd: estMin,
    estimated_refund_max_dzd: estMax,
    tariff_version: GAM_DEMO_TARIFF_V1.version,
    priority_level: priorityLevel,
    priority_score: priorityScore,
    recommended_sla_hours: slaHours,
    suggested_engineer_date: addAlgerianWorkingDays(
      workingDays,
      options?.referenceDate
    ),
    requires_manual_review: false,
    driveability_status: driveability.status,
    immobilizing_reasons: driveability.reasons,
  }
}

export function formatDzd(
  amount: number | null | undefined,
  locale: 'fr' | 'en' | 'ar' = 'fr'
): string {
  if (amount === null || amount === undefined) return '—'
  const numLocale = locale === 'ar' ? 'fr-DZ' : locale === 'en' ? 'en-US' : 'fr-FR'
  const formatted = new Intl.NumberFormat(numLocale).format(amount)
  return locale === 'ar' ? `${formatted} دج` : `${formatted} DZD`
}
