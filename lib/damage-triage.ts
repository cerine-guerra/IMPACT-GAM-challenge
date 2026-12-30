/**
 * Decoupled Deterministic Pricing Approximation, Triage Priority & Engineer SLA Engine.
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
}

/**
 * Editable GAM Demo Tariff Table (Algerian Dinars - DZD).
 * Replace these numbers with GAM's official actuarial grid when approved.
 */
export const GAM_DEMO_TARIFF_V1 = {
  version: 'gam-demo-tariff-v1',
  lowConfidenceThreshold: 0.65,
  // Base repair / refund envelope by CNN severity class (DZD)
  baseRangesDzd: {
    no_damage: { min: 0, max: 0 },
    minor: { min: 15000, max: 65000 },
    moderate: { min: 75000, max: 240000 },
    severe: { min: 260000, max: 850000 },
  },
  // Optional itemized component adjustments when CarDD bounding boxes are detected (DZD per unit, capped)
  componentAdjustmentsDzd: {
    scratch: { min: 6000, max: 18000 },
    dent: { min: 12000, max: 35000 },
    crack: { min: 15000, max: 45000 },
    flat_tire: { min: 14000, max: 32000 },
    broken_lamp: { min: 18000, max: 55000 },
    shattered_glass: { min: 30000, max: 95000 },
  } as Record<string, { min: number; max: number }>,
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
 * Tous Risques covers full vehicle damages; Dommages Collision / Tiers have narrower scope.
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
    return 0.65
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
  // Get YYYY-MM-DD in Africa/Algiers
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
 * Core separate function: maps CNN inference output + policy pack into
 * indicative DZD refund range, priority queue score, and earliest GAM engineer date.
 */
export function computeDamageTriage(
  inference: CnnInferenceResult,
  options?: { insurancePack?: string | null; referenceDate?: Date }
): DamageTriageResult {
  const confidence = Math.max(0, Math.min(1, Number(inference.confidence) || 0))
  const detections = Array.isArray(inference.detections) ? inference.detections : []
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
    }
  }

  // Upgrade protection: if CNN says no_damage/minor but detector clearly finds shattered glass or broken lamp
  let effectiveSeverity: 'no_damage' | 'minor' | 'moderate' | 'severe' =
    inference.severity
  const hasHighImpactPart = detections.some(
    (d) =>
      (d.label === 'shattered_glass' || d.label === 'broken_lamp') &&
      d.confidence >= 0.45
  )
  if (effectiveSeverity === 'no_damage' && detections.length > 0) {
    effectiveSeverity = hasHighImpactPart ? 'moderate' : 'minor'
  } else if (effectiveSeverity === 'minor' && hasHighImpactPart && affectedArea >= 12) {
    effectiveSeverity = 'moderate'
  }

  const base = GAM_DEMO_TARIFF_V1.baseRangesDzd[effectiveSeverity]
  const sla = GAM_DEMO_TARIFF_V1.slaPolicy[effectiveSeverity]
  const packFactor = getPolicyPackMultiplier(options?.insurancePack)

  // Itemized additive adjustment from detected CarDD parts (capped at 4 boxes to avoid inflation)
  let partMin = 0
  let partMax = 0
  for (const det of detections.slice(0, 4)) {
    const adj = GAM_DEMO_TARIFF_V1.componentAdjustmentsDzd[det.label]
    if (adj) {
      partMin += adj.min
      partMax += adj.max
    }
  }

  // Scale slightly by affected bounding-box area % for severe/moderate crashes
  const areaBonusFactor =
    effectiveSeverity === 'severe' && affectedArea > 35
      ? 1.15
      : effectiveSeverity === 'moderate' && affectedArea > 25
        ? 1.1
        : 1.0

  let estMin: number | null = null
  let estMax: number | null = null

  if (effectiveSeverity !== 'no_damage') {
    const rawMin = (base.min + partMin * 0.5) * packFactor * areaBonusFactor
    const rawMax = (base.max + partMax * 0.75) * packFactor * areaBonusFactor
    estMin = roundToNearest5000(rawMin)
    estMax = Math.max(estMin + 15000, roundToNearest5000(rawMax))
  } else {
    estMin = 0
    estMax = 0
  }

  // Priority score (0..100): Severe cars always sit at the very top of GAM's staff queue
  let priorityScore: number = sla.baseScore
  if (effectiveSeverity === 'severe') {
    priorityScore = Math.min(100, Math.round(sla.baseScore + confidence * 6 + Math.min(2, detections.length)))
  } else if (effectiveSeverity === 'moderate') {
    priorityScore = Math.min(84, Math.round(sla.baseScore + (hasHighImpactPart ? 6 : 0) + Math.min(5, detections.length * 2)))
  } else if (effectiveSeverity === 'minor') {
    priorityScore = Math.min(55, Math.round(sla.baseScore + Math.min(8, detections.length * 2)))
  }

  return {
    severity_level: effectiveSeverity,
    confidence: Number(confidence.toFixed(4)),
    estimated_refund_min_dzd: estMin,
    estimated_refund_max_dzd: estMax,
    tariff_version: GAM_DEMO_TARIFF_V1.version,
    priority_level: sla.priority,
    priority_score: priorityScore,
    recommended_sla_hours: sla.slaHours,
    suggested_engineer_date: addAlgerianWorkingDays(
      sla.workingDays,
      options?.referenceDate
    ),
    requires_manual_review: false,
  }
}

export function formatDzd(amount: number | null | undefined, locale: 'fr' | 'en' | 'ar' = 'fr'): string {
  if (amount === null || amount === undefined) return '—'
  const numLocale = locale === 'ar' ? 'fr-DZ' : locale === 'en' ? 'en-US' : 'fr-FR'
  const formatted = new Intl.NumberFormat(numLocale).format(amount)
  return locale === 'ar' ? `${formatted} دج` : `${formatted} DZD`
}
