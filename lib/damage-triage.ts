/**
 * Decoupled Deterministic Algerian Repair Valuation, GAM Policy Coverage/Ceiling Engine,
 * Multi-Angle Fusion, Triage Priority & Engineer SLA Engine.
 *
 * Kept strictly separate from the CNN neural network weights so GAM Assurance can swap
 * in official internal actuarial tariffs, franchises, and sub-limits at any time without
 * retraining neural networks.
 *
 * All DZD amounts are ADVISORY ESTIMATES ONLY (final valuation belongs exclusively to
 * the certified GAM automotive expert / expert automobile agréé under Ordonnance 95-07).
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

export type GamCoverageType =
  | 'all_risks'
  | 'intermediate_damage'
  | 'collision_third_party'
  | 'rc_glass'
  | 'rc_only'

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

export type PricingBreakdown = {
  tariff_version: string
  repair_cost_min_dzd: number
  repair_cost_max_dzd: number
  estimated_refund_min_dzd: number
  estimated_refund_max_dzd: number
  policy_pack_label: string
  coverage_type: GamCoverageType
  franchise_dzd: number
  ceiling_dzd: number | null // null = up to expert-assessed valeur vénale
  cap_applied: boolean
  possible_total_loss: boolean
  recours_eligible_if_not_at_fault: boolean
  vehicle_make: string | null
  vehicle_multiplier: number
  detected_parts_summary: { label: string; count: number; unit_dzd: number }[]
}

export type DamageTriageResult = {
  severity_level: DamageSeverity
  confidence: number
  estimated_refund_min_dzd: number | null
  estimated_refund_max_dzd: number | null
  repair_cost_min_dzd: number | null
  repair_cost_max_dzd: number | null
  pricing_breakdown: PricingBreakdown | null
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

export type PackCoverageRule = {
  coverageType: GamCoverageType
  packLabel: string
  franchiseDzd: number
  ceilingDzd: number | null // null => capped at expert-assessed valeur vénale
  glassCapDzd?: number
}

/**
 * Editable GAM Algeria Indicative Repair & Coverage Tariff Table (DZD / DA).
 * Reflects realistic 2025/2026 Algerian bodywork, OEM/adaptable spare parts, and paint labor
 * plus Algerian insurance contract rules (Ordonnance 95-07: valeur vénale, franchise, ceilings).
 */
export const GAM_DEMO_TARIFF_V1 = {
  version: 'gam-algeria-tariff-v3',
  lowConfidenceThreshold: 0.65,
  // Threshold above which the GAM expert must verify economic total loss (perte totale / valeur vénale)
  totalLossAlertThresholdDzd: 850000,
  // Realistic 2025/2026 Algerian workshop & structural bodywork baselines (DZD)
  baseMidpointDzd: {
    no_damage: 0,
    minor: 45000, // Single-panel repaint / light bodywork (4.5M centimes)
    moderate: 210000, // Multi-panel bodywork + bumper/fender/hood alignment (21M centimes)
    severe: 580000, // Heavy structural collision / marbre / radiator / multi-panel replacement (58M centimes)
  },
  // Itemized Algerian spare-part + labor unit costs (DZD per detected component)
  componentAddonDzd: {
    scratch: 12000,
    flat_tire: 22000,
    dent: 28000,
    crack: 30000,
    broken_lamp: 42000,
    shattered_glass: 65000,
  } as Record<string, number>,
  // Priority score & SLA working days (Algeria weekend = Friday & Saturday)
  slaPolicy: {
    severe: { priority: 'urgent' as PriorityLevel, baseScore: 93, slaHours: 24, workingDays: 1 },
    moderate: { priority: 'high' as PriorityLevel, baseScore: 72, slaHours: 72, workingDays: 3 },
    minor: { priority: 'normal' as PriorityLevel, baseScore: 42, slaHours: 120, workingDays: 5 },
    no_damage: { priority: 'low' as PriorityLevel, baseScore: 15, slaHours: 144, workingDays: 6 },
    manual_review: { priority: 'manual_review' as PriorityLevel, baseScore: 58, slaHours: 72, workingDays: 2 },
  },
} as const

/**
 * Resolves GAM Assurance policy pack into realistic Algerian coverage rules
 * (scope, indicative contractual franchise, and ceiling).
 */
export function resolveGamPackCoverage(
  insurancePack?: string | null
): PackCoverageRule {
  const raw = (insurancePack || '').trim()
  const normalized = raw.toLowerCase()

  if (normalized.includes('premium') || normalized.includes('gold')) {
    return {
      coverageType: 'all_risks',
      packLabel: raw || 'Pack Premium',
      franchiseDzd: 0,
      ceilingDzd: null, // Up to expert-assessed valeur vénale
    }
  }

  if (normalized.includes('tous risques') || normalized.includes('all risks')) {
    return {
      coverageType: 'all_risks',
      packLabel: raw || 'Pack Tous Risques',
      franchiseDzd: 15000,
      ceilingDzd: null, // Up to expert-assessed valeur vénale
    }
  }

  if (normalized.includes('dommage')) {
    return {
      coverageType: 'intermediate_damage',
      packLabel: raw || 'Pack Dommage',
      franchiseDzd: 20000,
      ceilingDzd: 500000,
    }
  }

  if (normalized.includes('confort') || normalized.includes('silver')) {
    return {
      coverageType: 'intermediate_damage',
      packLabel: raw || 'Pack Confort',
      franchiseDzd: 20000,
      ceilingDzd: 400000,
    }
  }

  if (normalized.includes('collision')) {
    return {
      coverageType: 'collision_third_party',
      packLabel: raw || 'Pack Collision',
      franchiseDzd: 20000,
      ceilingDzd: 350000,
    }
  }

  if (normalized.includes('bris de glace') || normalized.includes('glass')) {
    return {
      coverageType: 'rc_glass',
      packLabel: raw || 'Pack RC + Bris de glace',
      franchiseDzd: 5000,
      ceilingDzd: 90000,
      glassCapDzd: 90000,
    }
  }

  if (
    normalized.includes('base') ||
    normalized.includes('économique') ||
    normalized.includes('economique') ||
    normalized.includes('tiers') ||
    normalized === 'rc' ||
    normalized.includes('responsabilité civile')
  ) {
    return {
      coverageType: 'rc_only',
      packLabel: raw || 'Pack Base (RC)',
      franchiseDzd: 0,
      ceilingDzd: 0,
    }
  }

  // Fallback when pack is unspecified: standard Tous Risques indicative cover
  return {
    coverageType: 'all_risks',
    packLabel: raw || 'Pack Tous Risques',
    franchiseDzd: 15000,
    ceilingDzd: null,
  }
}

/**
 * Spare-parts cost multiplier by vehicle brand segment in Algeria.
 */
export function getVehicleMakeMultiplier(vehicleMake?: string | null): number {
  const m = (vehicleMake || '').trim().toLowerCase()
  if (!m || m === 'n/a') return 1.0
  if (
    m.includes('mercedes') ||
    m.includes('bmw') ||
    m.includes('audi') ||
    m.includes('porsche') ||
    m.includes('land rover') ||
    m.includes('range rover') ||
    m.includes('volvo')
  ) {
    return 1.35
  }
  if (
    m.includes('volkswagen') ||
    m.includes('vw') ||
    m.includes('toyota') ||
    m.includes('skoda') ||
    m.includes('opel') ||
    m.includes('nissan') ||
    m.includes('honda') ||
    m.includes('ford')
  ) {
    return 1.12
  }
  return 1.0
}

/**
 * Legacy helper retained for backwards compatibility.
 */
export function getPolicyPackMultiplier(insurancePack?: string | null): number {
  const rule = resolveGamPackCoverage(insurancePack)
  if (rule.coverageType === 'all_risks') return 1.0
  if (rule.coverageType === 'intermediate_damage') return 0.9
  if (rule.coverageType === 'collision_third_party') return 0.85
  if (rule.coverageType === 'rc_glass') return 0.5
  return 0.0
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
 * Effective severity of a single angle, combining ConvNeXt-Tiny severity logits
 * with YOLO11s CarDD damage-part geometry so heavy multi-part crashes are never
 * under-classified as moderate.
 */
function resolveAngleEffectiveSeverity(
  inf: CnnInferenceResult
): 'no_damage' | 'minor' | 'moderate' | 'severe' {
  let sev = inf.severity
  const dets = Array.isArray(inf.detections) ? inf.detections : []
  const area = Math.max(0, Math.min(100, Number(inf.affected_area_pct) || 0))
  const severeProb = Number(inf.probabilities?.severe ?? 0)

  const hasShatteredGlass = dets.some(
    (d) => d.label === 'shattered_glass' && d.confidence >= 0.32
  )
  const hasBrokenLamp = dets.some(
    (d) => d.label === 'broken_lamp' && d.confidence >= 0.35
  )
  const dentOrCrackCount = dets.filter(
    (d) => (d.label === 'dent' || d.label === 'crack') && d.confidence >= 0.22
  ).length
  const hasHighImpactPart = hasShatteredGlass || hasBrokenLamp

  if (sev === 'no_damage' && dets.length > 0) {
    sev = hasHighImpactPart ? 'moderate' : 'minor'
  } else if (sev === 'minor' && hasHighImpactPart && (area >= 8 || dets.length >= 2)) {
    sev = 'moderate'
  }

  if (sev === 'moderate') {
    const heavyMultiPartCrash =
      (hasShatteredGlass && (hasBrokenLamp || dentOrCrackCount >= 2)) ||
      (hasHighImpactPart && area >= 22 && dets.length >= 4) ||
      (severeProb >= 0.28 && dets.length >= 4 && area >= 15) ||
      (dets.length >= 6 && area >= 24)
    if (heavyMultiPartCrash) {
      sev = 'severe'
    }
  }

  return sev
}

/**
 * Multi-angle AI fusion: combines predictions from multiple accident photos
 * (front, rear, side, close-up) into a single higher-accuracy claim decision.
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
        severity: eff,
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

  // Combine part labels across angles (capped at 3 per class across multiple sides)
  const labelCounts = new Map<string, number>()
  for (const item of scored) {
    for (const det of item.inference.detections) {
      const prev = labelCounts.get(det.label) || 0
      if (prev < 3) {
        labelCounts.set(det.label, prev + 1)
      }
    }
  }
  const combinedPartLabels: string[] = []
  for (const [label, count] of labelCounts.entries()) {
    for (let i = 0; i < count; i++) combinedPartLabels.push(label)
  }

  const anyQualityOk = scored.some((s) => s.inference.image_quality_ok)
  const maxAreaPct = Math.max(...scored.map((s) => s.inference.affected_area_pct))
  const totalInferenceMs = scored.reduce(
    (sum, s) => sum + (s.inference.inference_ms || 0),
    0
  )

  const corroboratingAngles = scored.filter(
    (s) => s.rank >= Math.max(1, primary.rank - 1)
  ).length
  const fusedConfidence = Math.min(
    0.98,
    Number(
      (
        primary.inference.confidence + (corroboratingAngles >= 2 ? 0.04 : 0)
      ).toFixed(4)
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
 * - Immobilized / non-driveable (shattered glass, flat tire, severe structural damage) -> URGENT (24h / 1 working day)
 * - Restricted (broken lamp) -> HIGH (48h / 2 working days)
 * - Driveable (scratches, light dents) -> NORMAL (5 working days)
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
  if (hasConfident('shattered_glass', 0.4)) {
    reasons.add('shattered_glass')
  }
  if (detections.some((d) => d.label === 'flat_tire' && d.confidence >= 0.55)) {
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
 * + vehicle make into:
 * 1) Realistic 2025/2026 Algerian Workshop Repair Estimate (tight +/-14% to +/-17% range)
 * 2) Policy-aware GAM Indemnification Estimate (applying franchise, pack ceiling, glass-only, or RC rules)
 * 3) Driveability-weighted priority score & earliest GAM engineer date.
 */
export function computeDamageTriage(
  inference: CnnInferenceResult,
  options?: {
    insurancePack?: string | null
    vehicleMake?: string | null
    referenceDate?: Date
  }
): DamageTriageResult {
  const rawConfidence = Math.max(0, Math.min(1, Number(inference.confidence) || 0))
  const detections = Array.isArray(inference.detections) ? inference.detections : []
  const partLabels =
    inference.combined_part_labels && inference.combined_part_labels.length > 0
      ? inference.combined_part_labels
      : detections.map((d) => d.label)
  const affectedArea = Math.max(0, Math.min(100, Number(inference.affected_area_pct) || 0))

  // Ensemble confidence calibration: if ConvNeXt splits probability across moderate/severe (low no_damage <= 0.12)
  // while YOLO11s confirms multiple high-confidence damage boxes (>= 0.70), use combined damage confidence
  // so obviously crashed cars never get falsely sent to manual_review with null pricing.
  const noDamageProb = Number(inference.probabilities?.no_damage ?? 0)
  const strongBoxes = detections.filter((d) => d.confidence >= 0.7).length
  const confidence =
    rawConfidence < GAM_DEMO_TARIFF_V1.lowConfidenceThreshold &&
    inference.image_quality_ok &&
    noDamageProb <= 0.12 &&
    strongBoxes >= 2
      ? Math.min(0.88, Math.max(rawConfidence, Number((1 - noDamageProb).toFixed(4))))
      : rawConfidence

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
      repair_cost_min_dzd: null,
      repair_cost_max_dzd: null,
      pricing_breakdown: null,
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
  const packRule = resolveGamPackCoverage(options?.insurancePack)
  const vehicleMult = getVehicleMakeMultiplier(options?.vehicleMake)

  // Group detected parts cleanly (capped at 6 total parts to avoid overlapping box inflation)
  const cappedParts = partLabels.slice(0, 6)
  const partCountMap = new Map<string, number>()
  let partAddonTotal = 0
  for (const label of cappedParts) {
    const unit = GAM_DEMO_TARIFF_V1.componentAddonDzd[label] ?? 15000
    partAddonTotal += unit
    partCountMap.set(label, (partCountMap.get(label) || 0) + 1)
  }

  const detectedPartsSummary = Array.from(partCountMap.entries()).map(
    ([label, count]) => ({
      label,
      count,
      unit_dzd: GAM_DEMO_TARIFF_V1.componentAddonDzd[label] ?? 15000,
    })
  )

  // Smooth surface-area factor (0.95x for tiny localized mark up to 1.40x for massive full-front crush)
  const areaFactor =
    effectiveSeverity === 'no_damage'
      ? 1.0
      : 0.95 + Math.min(0.45, (affectedArea / 100) * 1.1)

  const multiAngle = (inference.angles_analyzed || 1) >= 2
  const spread = confidence >= 0.85 || multiAngle ? 0.14 : 0.17

  let repairMin = 0
  let repairMax = 0
  let refundMin = 0
  let refundMax = 0
  let capApplied = false
  let possibleTotalLoss = false
  let recoursEligible = false

  if (effectiveSeverity !== 'no_damage') {
    // 1. Realistic Algerian Workshop Repair Estimate (independent of insurance pack)
    const partWeight = effectiveSeverity === 'severe' ? 0.85 : 0.75
    const repairMidpoint = (baseMid + partAddonTotal * partWeight) * areaFactor * vehicleMult
    repairMin = Math.max(15000, roundToNearest5000(repairMidpoint * (1 - spread)))
    repairMax = Math.max(repairMin + 10000, roundToNearest5000(repairMidpoint * (1 + spread)))
    possibleTotalLoss =
      effectiveSeverity === 'severe' &&
      repairMidpoint >= GAM_DEMO_TARIFF_V1.totalLossAlertThresholdDzd

    // 2. Policy-Aware GAM Indemnification Calculation (Ordonnance 95-07 rules)
    if (packRule.coverageType === 'rc_only') {
      // Compulsory RC covers third parties ONLY (0 DZD direct own-fault cover; full repair via recours if not at fault)
      refundMin = 0
      refundMax = 0
      recoursEligible = true
    } else if (packRule.coverageType === 'rc_glass') {
      // Direct own-fault cover applies ONLY to detected glass (shattered_glass) up to glass cap
      const glassCount = partCountMap.get('shattered_glass') || 0
      recoursEligible = true
      if (glassCount > 0) {
        const glassMid =
          Math.min(2, glassCount) *
          GAM_DEMO_TARIFF_V1.componentAddonDzd.shattered_glass *
          vehicleMult
        const glassCap = packRule.glassCapDzd ?? 90000
        const rawMin = Math.max(0, roundToNearest5000(glassMid * 0.85 - packRule.franchiseDzd))
        const rawMax = Math.max(rawMin, roundToNearest5000(glassMid * 1.15 - packRule.franchiseDzd))
        refundMin = Math.min(glassCap, rawMin)
        refundMax = Math.min(glassCap, rawMax)
        capApplied = rawMax > glassCap
      } else {
        refundMin = 0
        refundMax = 0
      }
    } else {
      // all_risks (Tous Risques / Premium), intermediate_damage (Dommage / Confort), collision_third_party (Collision)
      const afterFranchiseMin = Math.max(0, roundToNearest5000(repairMin - packRule.franchiseDzd))
      const afterFranchiseMax = Math.max(
        afterFranchiseMin,
        roundToNearest5000(repairMax - packRule.franchiseDzd)
      )

      if (packRule.ceilingDzd !== null) {
        refundMin = Math.min(packRule.ceilingDzd, afterFranchiseMin)
        refundMax = Math.min(packRule.ceilingDzd, afterFranchiseMax)
        capApplied = afterFranchiseMax > packRule.ceilingDzd
      } else {
        refundMin = afterFranchiseMin
        refundMax = afterFranchiseMax
      }

      recoursEligible =
        packRule.coverageType === 'collision_third_party' ||
        packRule.franchiseDzd > 0
    }
  }

  const pricingBreakdown: PricingBreakdown = {
    tariff_version: GAM_DEMO_TARIFF_V1.version,
    repair_cost_min_dzd: repairMin,
    repair_cost_max_dzd: repairMax,
    estimated_refund_min_dzd: refundMin,
    estimated_refund_max_dzd: refundMax,
    policy_pack_label: packRule.packLabel,
    coverage_type: packRule.coverageType,
    franchise_dzd: packRule.franchiseDzd,
    ceiling_dzd: packRule.ceilingDzd,
    cap_applied: capApplied,
    possible_total_loss: possibleTotalLoss,
    recours_eligible_if_not_at_fault: recoursEligible,
    vehicle_make:
      options?.vehicleMake && options.vehicleMake !== 'N/A'
        ? options.vehicleMake
        : null,
    vehicle_multiplier: vehicleMult,
    detected_parts_summary: detectedPartsSummary,
  }

  // Driveability-first prioritization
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
    priorityLevel = 'high'
    slaHours = 48
    workingDays = 2
    priorityScore = Math.min(86, Math.round(78 + Math.min(6, partLabels.length * 2)))
  } else if (effectiveSeverity === 'moderate') {
    priorityScore = Math.min(76, Math.round(66 + Math.min(8, partLabels.length * 2)))
  } else if (effectiveSeverity === 'minor') {
    priorityLevel = 'normal'
    slaHours = 120
    workingDays = 5
    priorityScore = Math.min(48, Math.round(36 + Math.min(8, partLabels.length * 2)))
  }

  return {
    severity_level: effectiveSeverity,
    confidence: Number(confidence.toFixed(4)),
    estimated_refund_min_dzd: refundMin,
    estimated_refund_max_dzd: refundMax,
    repair_cost_min_dzd: repairMin,
    repair_cost_max_dzd: repairMax,
    pricing_breakdown: pricingBreakdown,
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
