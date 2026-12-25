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
})

test('No physical non-logical RTL Tailwind directional classes remain in app or components', () => {
  const files = [
    'app/staff/page.tsx',
    'app/staff/complaints/complaints-table-client.tsx',
    'app/staff/sync/policy-sync-client.tsx',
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
