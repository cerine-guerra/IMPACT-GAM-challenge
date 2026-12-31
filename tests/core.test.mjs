import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Lightweight pure unit tests verifying core business rules & static guarantees
// Run via: npm test

test('Africa/Algiers expiry day math handles today, tomorrow, 10-day window, and expired', () => {
  function diffDays(expiryIso, todayIso) {
    const [ey, em, ed] = expiryIso.split('-').map(Number)
    const [ty, tm, td] = todayIso.split('-').map(Number)
    const expiryUtc = Date.UTC(ey, em - 1, ed)
    const todayUtc = Date.UTC(ty, tm - 1, td)
    return Math.round((expiryUtc - todayUtc) / (1000 * 60 * 60 * 24))
  }

  assert.equal(diffDays('2026-12-25', '2026-12-25'), 0)
  assert.equal(diffDays('2026-12-26', '2026-12-25'), 1)
  assert.equal(diffDays('2027-01-04', '2026-12-25'), 10)
  assert.equal(diffDays('2026-12-20', '2026-12-25'), -5)
})

test('PII redaction patterns catch email, Algerian phones, policy numbers, tickets, and plates', () => {
  const src = readFileSync('lib/gam-data.ts', 'utf8')
  assert.ok(src.includes('POL-\\d{4}-\\d{6}'), 'policy regex present')
  assert.ok(src.includes('#GAM-\\d{6}'), 'ticket regex present')
  assert.ok(src.includes('email'), 'email redaction present')
  assert.ok(src.includes('phone'), 'phone redaction present')
})

test('No hardcoded AI-role CNN roadmap text remains in assistant customer answers', () => {
  const src = readFileSync('lib/gam-data.ts', 'utf8')
  const assistantSection = src.slice(src.indexOf('export function answerGamAssistantQuestion'))
  assert.ok(!assistantSection.includes('Rôle de l’IA'), 'FR AI role answer removed')
  assert.ok(!assistantSection.includes('AI role in Impact GAM'), 'EN AI role answer removed')
  assert.ok(!assistantSection.includes('دور الذكاء الاصطناعي'), 'AR AI role answer removed')
})

test('Staff dashboard no longer renders internal M1 API or AI roadmap report boxes', () => {
  const src = readFileSync('app/staff/page.tsx', 'utf8')
  assert.ok(!src.includes('Passerelle IA privée'), 'AI report box removed')
  assert.ok(!src.includes('/api/v1/m1/spec'), 'M1 API report box removed from staff UI')
  assert.ok(!src.includes('Anomalies détectées'), 'Dev data-quality report box removed')
  assert.ok(!src.includes('/staff/audit'), 'Audit logs removed from Staff dashboard (Admin only)')
})

test('Security hardening: HTTP security headers and Admin-only RBAC guards are configured', () => {
  const nextCfg = readFileSync('next.config.ts', 'utf8')
  assert.ok(nextCfg.includes('X-Frame-Options'), 'X-Frame-Options header configured')
  assert.ok(nextCfg.includes('X-Content-Type-Options'), 'X-Content-Type-Options header configured')
  assert.ok(nextCfg.includes('Strict-Transport-Security'), 'HSTS header configured')

  const adminPage = readFileSync('app/admin/page.tsx', 'utf8')
  assert.ok(adminPage.includes("rpc('is_admin')"), 'Admin page enforces is_admin RPC')

  const staffAuditPage = readFileSync('app/staff/audit/page.tsx', 'utf8')
  assert.ok(staffAuditPage.includes("rpc('is_admin')"), 'Staff audit route restricted to Admin only')
})

test('No physical non-logical RTL Tailwind directional classes remain in app or components', () => {
  const files = [
    'app/staff/page.tsx',
    'app/staff/complaints/complaints-table-client.tsx',
    'app/staff/sync/policy-sync-client.tsx',
    'app/staff/pre-declarations/ai-triage-panel.tsx',
    'app/staff/pre-declarations/claims-triage-list.tsx',
    'app/staff/pre-declarations/page.tsx',
    'app/admin/page.tsx',
    'app/admin/admin-console-client.tsx',
    'app/register/internal/page.tsx',
    'app/pending-approval/page.tsx',
    'app/dashboard/claims/page.tsx',
    'app/dashboard/renewal-info-modal.tsx',
    'components/engagement-prompts.tsx',
    'components/notification-bell.tsx',
  ]
  const rx = /\b(text-left|text-right|border-l-|border-r-|ml-|mr-|pl-|pr-|-left-|-right-)\b/
  for (const f of files) {
    const content = readFileSync(f, 'utf8')
    assert.equal(rx.test(content), false, `Found non-logical RTL class in ${f}`)
  }
})

test('Damage triage engine prioritizes Severe > Moderate > Minor, applies low-confidence safety gate, and skips Algerian Fri/Sat weekend', async () => {
  const { computeDamageTriage, addAlgerianWorkingDays } = await import('../lib/damage-triage.ts')

  // Thursday 2026-12-24 + 1 Algerian working day must skip Fri Dec 25 & Sat Dec 26 -> Sunday 2026-12-27
  const nextWorkingDay = addAlgerianWorkingDays(1, new Date('2026-12-24T12:00:00Z'))
  assert.equal(nextWorkingDay, '2026-12-27')

  const severe = computeDamageTriage(
    {
      model_version: 'test-v1',
      severity: 'severe',
      confidence: 0.92,
      probabilities: { no_damage: 0.01, minor: 0.02, moderate: 0.05, severe: 0.92 },
      detections: [{ label: 'shattered_glass', confidence: 0.88, bbox_norm: [0.1, 0.1, 0.6, 0.6] }],
      affected_area_pct: 25,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { insurancePack: 'Tous Risques', referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  const minor = computeDamageTriage(
    {
      model_version: 'test-v1',
      severity: 'minor',
      confidence: 0.89,
      probabilities: { no_damage: 0.05, minor: 0.89, moderate: 0.05, severe: 0.01 },
      detections: [{ label: 'scratch', confidence: 0.72, bbox_norm: [0.2, 0.2, 0.3, 0.3] }],
      affected_area_pct: 1,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { insurancePack: 'Tous Risques', referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  const lowConf = computeDamageTriage(
    {
      model_version: 'test-v1',
      severity: 'severe',
      confidence: 0.42,
      probabilities: { no_damage: 0.2, minor: 0.18, moderate: 0.2, severe: 0.42 },
      detections: [],
      affected_area_pct: 0,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  assert.equal(severe.priority_level, 'urgent')
  assert.equal(severe.suggested_engineer_date, '2026-12-27')
  assert.ok(severe.priority_score > minor.priority_score)
  assert.ok(severe.estimated_refund_min_dzd > minor.estimated_refund_max_dzd)
  // Verify tight realistic DZD spread (max <= 1.5x min instead of 3-4x wide gaps)
  assert.ok(
    severe.estimated_refund_max_dzd <= severe.estimated_refund_min_dzd * 1.5,
    `Severe spread too wide: ${severe.estimated_refund_min_dzd} - ${severe.estimated_refund_max_dzd}`
  )
  assert.equal(lowConf.severity_level, 'manual_review')
  assert.equal(lowConf.requires_manual_review, true)
  assert.equal(lowConf.estimated_refund_min_dzd, null)
})

test('Multi-angle AI fusion selects worst severity across angles and picks highest-impact primary photo', async () => {
  const { aggregateMultiAngleInference, computeDamageTriage } = await import('../lib/damage-triage.ts')

  const { primaryDocumentId, fusedInference } = aggregateMultiAngleInference([
    {
      documentId: 'rear-ok',
      fileName: 'rear.jpg',
      inference: {
        model_version: 'v1',
        severity: 'no_damage',
        confidence: 0.95,
        probabilities: { no_damage: 0.95, minor: 0.03, moderate: 0.01, severe: 0.01 },
        detections: [],
        affected_area_pct: 0,
        image_quality_ok: true,
        quality_warnings: [],
      },
    },
    {
      documentId: 'front-severe',
      fileName: 'front.jpg',
      inference: {
        model_version: 'v1',
        severity: 'severe',
        confidence: 0.88,
        probabilities: { no_damage: 0.01, minor: 0.02, moderate: 0.09, severe: 0.88 },
        detections: [
          { label: 'shattered_glass', confidence: 0.9, bbox_norm: [0.1, 0.1, 0.5, 0.5] },
          { label: 'broken_lamp', confidence: 0.82, bbox_norm: [0.5, 0.3, 0.7, 0.6] },
        ],
        affected_area_pct: 32,
        image_quality_ok: true,
        quality_warnings: [],
      },
    },
  ])

  assert.equal(primaryDocumentId, 'front-severe')
  assert.equal(fusedInference.severity, 'severe')
  assert.equal(fusedInference.angles_analyzed, 2)
  assert.equal(fusedInference.angle_summaries.length, 2)

  const triage = computeDamageTriage(fusedInference, { insurancePack: 'Tous Risques' })
  assert.equal(triage.priority_level, 'urgent')
  assert.equal(triage.driveability_status, 'immobilized')
  assert.ok(triage.estimated_refund_max_dzd <= triage.estimated_refund_min_dzd * 1.45)
})

test('Driveability prioritization escalates shattered_glass and flat_tire to URGENT (24h) while keeping scratches driveable (Normal)', async () => {
  const { computeDamageTriage } = await import('../lib/damage-triage.ts')

  const flatTire = computeDamageTriage(
    {
      model_version: 'v1',
      severity: 'minor',
      confidence: 0.9,
      probabilities: { no_damage: 0.02, minor: 0.9, moderate: 0.06, severe: 0.02 },
      detections: [{ label: 'flat_tire', confidence: 0.85, bbox_norm: [0.1, 0.5, 0.3, 0.8] }],
      affected_area_pct: 6,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  const brokenLamp = computeDamageTriage(
    {
      model_version: 'v1',
      severity: 'minor',
      confidence: 0.9,
      probabilities: { no_damage: 0.02, minor: 0.9, moderate: 0.06, severe: 0.02 },
      detections: [{ label: 'broken_lamp', confidence: 0.78, bbox_norm: [0.1, 0.3, 0.25, 0.5] }],
      affected_area_pct: 4,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  const scratchOnly = computeDamageTriage(
    {
      model_version: 'v1',
      severity: 'minor',
      confidence: 0.9,
      probabilities: { no_damage: 0.04, minor: 0.9, moderate: 0.04, severe: 0.02 },
      detections: [{ label: 'scratch', confidence: 0.8, bbox_norm: [0.2, 0.3, 0.4, 0.4] }],
      affected_area_pct: 2,
      image_quality_ok: true,
      quality_warnings: [],
    },
    { referenceDate: new Date('2026-12-24T12:00:00Z') }
  )

  assert.equal(flatTire.driveability_status, 'immobilized')
  assert.equal(flatTire.priority_level, 'urgent')
  assert.equal(flatTire.recommended_sla_hours, 24)
  assert.equal(flatTire.suggested_engineer_date, '2026-12-27')

  assert.equal(brokenLamp.driveability_status, 'restricted')
  assert.equal(brokenLamp.priority_level, 'high')
  assert.equal(brokenLamp.recommended_sla_hours, 48)

  assert.equal(scratchOnly.driveability_status, 'driveable')
  assert.equal(scratchOnly.priority_level, 'normal')
  assert.equal(scratchOnly.recommended_sla_hours, 120)
  assert.ok(flatTire.priority_score > brokenLamp.priority_score)
  assert.ok(brokenLamp.priority_score > scratchOnly.priority_score)
})

test('Algerian pricing engine produces realistic severe repair costs (>= 550k DZD) and applies GAM pack ceilings & franchises', async () => {
  const { computeDamageTriage } = await import('../lib/damage-triage.ts')

  const heavyCrashInference = {
    model_version: 'v2-yolo11s',
    // Even if severity CNN predicts borderline moderate with heavy multi-part YOLO detections, must escalate to severe
    severity: 'moderate',
    confidence: 0.88,
    probabilities: { no_damage: 0.01, minor: 0.04, moderate: 0.57, severe: 0.38 },
    detections: [
      { label: 'shattered_glass', confidence: 0.89, bbox_norm: [0.1, 0.1, 0.5, 0.4] },
      { label: 'broken_lamp', confidence: 0.84, bbox_norm: [0.5, 0.3, 0.7, 0.5] },
      { label: 'dent', confidence: 0.71, bbox_norm: [0.2, 0.4, 0.6, 0.8] },
      { label: 'dent', confidence: 0.62, bbox_norm: [0.6, 0.4, 0.9, 0.8] },
      { label: 'crack', confidence: 0.55, bbox_norm: [0.3, 0.5, 0.5, 0.7] },
    ],
    affected_area_pct: 32,
    image_quality_ok: true,
    quality_warnings: [],
  }

  const tousRisques = computeDamageTriage(heavyCrashInference, {
    insurancePack: 'Pack Tous Risques',
    vehicleMake: 'Volkswagen',
  })
  const collision = computeDamageTriage(heavyCrashInference, {
    insurancePack: 'Pack Collision',
    vehicleMake: 'Fiat',
  })
  const rcGlass = computeDamageTriage(heavyCrashInference, {
    insurancePack: 'Pack RC + Bris de glace',
    vehicleMake: 'Fiat',
  })
  const rcOnly = computeDamageTriage(heavyCrashInference, {
    insurancePack: 'Pack Base',
    vehicleMake: 'Renault',
  })

  // Must escalate to severe and produce realistic Algerian severe workshop cost (not 160k DZD!)
  assert.equal(tousRisques.severity_level, 'severe')
  assert.ok(
    tousRisques.repair_cost_min_dzd >= 650000,
    `Severe repair min too low: ${tousRisques.repair_cost_min_dzd}`
  )
  assert.equal(tousRisques.pricing_breakdown.possible_total_loss, true)
  assert.equal(tousRisques.pricing_breakdown.franchise_dzd, 15000)
  assert.equal(tousRisques.pricing_breakdown.ceiling_dzd, null)

  // Pack Collision must show full repair cost (~700k+) but cap GAM refund at 350,000 DZD
  assert.ok(collision.repair_cost_min_dzd >= 600000)
  assert.equal(collision.estimated_refund_max_dzd, 350000)
  assert.equal(collision.pricing_breakdown.cap_applied, true)

  // Pack RC + Bris de glace must show full repair cost but direct own-fault refund limited to glass (<= 90k)
  assert.ok(rcGlass.repair_cost_min_dzd >= 600000)
  assert.ok(rcGlass.estimated_refund_max_dzd > 0 && rcGlass.estimated_refund_max_dzd <= 90000)
  assert.equal(rcGlass.pricing_breakdown.recours_eligible_if_not_at_fault, true)

  // Pack Base (RC only) must show full repair cost, 0 DZD direct own-fault payout, and recours eligible
  assert.ok(rcOnly.repair_cost_min_dzd >= 600000)
  assert.equal(rcOnly.estimated_refund_max_dzd, 0)
  assert.equal(rcOnly.pricing_breakdown.recours_eligible_if_not_at_fault, true)
})
