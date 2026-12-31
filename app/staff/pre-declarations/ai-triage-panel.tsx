'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Images,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  Wrench,
} from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'
import {
  formatDzd,
  type AngleSummary,
  type DamageDetection,
  type DamageSeverity,
  type PricingBreakdown,
  type PriorityLevel,
} from '@/lib/damage-triage'

export type StaffAiAssessment = {
  id: string
  document_id: string | null
  model_version: string
  severity_level: DamageSeverity
  confidence: number
  probabilities: Record<string, unknown>
  detections: DamageDetection[]
  affected_area_pct: number
  image_quality_ok: boolean
  quality_warnings: string[]
  estimated_refund_min_dzd: number | null
  estimated_refund_max_dzd: number | null
  tariff_version: string
  priority_level: PriorityLevel
  priority_score: number
  recommended_sla_hours: number
  suggested_engineer_date: string | null
  confirmed_engineer_date: string | null
  assigned_engineer_name: string | null
  engineer_notes: string | null
  staff_override_severity: string | null
  analyzed_at: string
  scheduled_at: string | null
}

type DocOption = {
  document_id: string
  document_type: string
  file_name: string
  mime_type: string
  download_url?: string | null
}

const IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

const LABELS: Record<
  Locale,
  {
    sectionTitle: string
    sectionSub: string
    selectPhoto: string
    noImageDocs: string
    runBtn: string
    running: string
    rerunBtn: string
    analyzeAllBtn: (n: number) => string
    multiAngleTitle: (n: number) => string
    angleBoxes: (n: number) => string
    primaryAngleTag: string
    driveabilityLabels: Record<'immobilized' | 'restricted' | 'driveable', string>
    severity: string
    confidence: string
    priority: string
    estRange: string
    repairEstimateLabel: string
    gamRefundLabel: string
    franchiseLabel: string
    ceilingLabel: string
    valeurVenaleCap: string
    capAppliedBadge: string
    totalLossAlert: string
    coverageNotes: Record<PricingBreakdown['coverage_type'], string>
    estDisclaimer: string
    pendingValuation: string
    detectedParts: string
    noBoxes: string
    areaAffected: string
    qualityWarn: string
    scheduleTitle: string
    suggestedDate: string
    inspectionDate: string
    engineerName: string
    engineerPlaceholder: string
    overrideLabel: string
    overrideNone: string
    notesLabel: string
    notesPlaceholder: string
    confirmBtn: string
    saving: string
    confirmedBadge: (d: string) => string
    savedOk: string
    sevLabels: Record<DamageSeverity, string>
    prioLabels: Record<PriorityLevel, string>
    partLabels: Record<string, string>
    slaText: (h: number) => string
  }
> = {
  fr: {
    sectionTitle: 'Triage IA des dommages & Priorité d’expertise',
    sectionSub:
      'Analyse CNN (gravité + zones endommagées) suivie d’une estimation indicative séparée et d’une priorisation vers l’expert GAM.',
    selectPhoto: 'Photo d’accident à analyser',
    noImageDocs:
      'Aucune photo (JPG/PNG/WEBP) déposée pour lancer l’analyse CNN. Vous pouvez tout de même programmer un rendez-vous d’expertise manuellement.',
    runBtn: 'Lancer l’analyse CNN',
    running: 'Analyse CNN en cours…',
    rerunBtn: 'Analyser cette photo',
    analyzeAllBtn: (n) => `Analyser toutes les photos (${n} angles)`,
    multiAngleTitle: (n) => `Synthèse multi-angles (${n} photos analysées)`,
    angleBoxes: (n) => `${n} zone(s)`,
    primaryAngleTag: 'Angle principal',
    driveabilityLabels: {
      immobilized: 'Véhicule non roulant / Sécurité critique — Priorité immédiate (24h)',
      restricted: 'Restriction sécurité (optique / éclairage) — Priorité élevée (48h)',
      driveable: 'Véhicule roulant (dommages esthétiques / légers) — File standard',
    },
    severity: 'Gravité détectée',
    confidence: 'Confiance',
    priority: 'Priorité file staff',
    estRange: 'Fourchette indicative de réparation / remboursement',
    repairEstimateLabel: 'Coût estimé des réparations (atelier Algérie)',
    gamRefundLabel: 'Indemnisation estimée GAM',
    franchiseLabel: 'Franchise indicative',
    ceilingLabel: 'Plafond contrat',
    valeurVenaleCap: 'Valeur vénale (à dire d’expert)',
    capAppliedBadge: 'Plafond contractuel atteint',
    totalLossAlert:
      'Alerte perte totale possible : l’expert GAM doit comparer les réparations à la valeur vénale du véhicule.',
    coverageNotes: {
      all_risks:
        'Couverture Tous Risques : prise en charge jusqu’à la valeur vénale (hors vétusté éventuelle sur pièces d’usure).',
      intermediate_damage:
        'Couverture intermédiaire plafonnée selon les conditions particulières.',
      collision_third_party:
        'Dommages Collision : valable uniquement en cas de choc avec un tiers identifié (plafond contractuel appliqué).',
      rc_glass:
        'RC + Bris de glace : couverture directe limitée au vitrage si responsable ; réparation totale récupérable via recours si tiers responsable.',
      rc_only:
        'Responsabilité Civile uniquement : 0 DZD en cas de faute (couvre les tiers) ; réparation complète via recours si non responsable.',
    },
    estDisclaimer:
      'Estimation indicative (barème Algérie démo · Ordonnance 95-07) · Validation finale réservée à l’expert automobile GAM.',
    pendingValuation: 'Vérification manuelle requise avant estimation',
    detectedParts: 'Zones / dommages repérés',
    noBoxes: 'Aucune zone localisée supplémentaire',
    areaAffected: 'Surface visuelle touchée',
    qualityWarn: 'Alerte qualité photo : vérification humaine recommandée.',
    scheduleTitle: 'Rendez-vous expert automobile GAM',
    suggestedDate: 'Date suggérée (SLA Algérie)',
    inspectionDate: 'Date d’expertise confirmée',
    engineerName: 'Expert GAM assigné',
    engineerPlaceholder: 'Ex. Ing. K. Benali',
    overrideLabel: 'Correction humaine (optionnel)',
    overrideNone: 'Conserver le résultat IA',
    notesLabel: 'Instructions pour le client / l’expert',
    notesPlaceholder: 'Ex. Apporter la carte grise et le constat à l’agence.',
    confirmBtn: 'Confirmer le rendez-vous expert',
    saving: 'Enregistrement…',
    confirmedBadge: (d) => `Expertise confirmée : ${d}`,
    savedOk: 'Rendez-vous d’expertise confirmé et client notifié.',
    sevLabels: {
      no_damage: 'Aucun dommage visible',
      minor: 'Mineur',
      moderate: 'Modéré',
      severe: 'Sévère',
      manual_review: 'Revue manuelle requise',
    },
    prioLabels: {
      urgent: 'URGENT (Prioritaire)',
      high: 'ÉLEVÉE',
      normal: 'NORMALE',
      low: 'BASSE',
      manual_review: 'VÉRIFICATION',
    },
    partLabels: {
      dent: 'Bosse / Enfoncement',
      scratch: 'Rayure',
      crack: 'Fissure',
      shattered_glass: 'Bris de glace',
      broken_lamp: 'Optique cassée',
      flat_tire: 'Pneu crevé',
    },
    slaText: (h) => `Objectif prise en charge : ${h}h`,
  },
  en: {
    sectionTitle: 'AI Damage Triage & Engineer Priority',
    sectionSub:
      'CNN severity and damage-box analysis paired with a separate indicative DZD estimate and priority scheduling for GAM engineers.',
    selectPhoto: 'Accident photo to analyze',
    noImageDocs:
      'No image photo (JPG/PNG/WEBP) uploaded yet for CNN analysis. You can still schedule a GAM engineer inspection manually.',
    runBtn: 'Run CNN Damage Assessment',
    running: 'Running CNN analysis…',
    rerunBtn: 'Analyze selected photo',
    analyzeAllBtn: (n) => `Analyze all photos (${n} angles)`,
    multiAngleTitle: (n) => `Multi-angle synthesis (${n} photos analyzed)`,
    angleBoxes: (n) => `${n} box(es)`,
    primaryAngleTag: 'Primary angle',
    driveabilityLabels: {
      immobilized: 'Non-driveable / Safety-critical damage — Immediate Urgent priority (24h)',
      restricted: 'Safety restriction (broken lamp) — High priority (48h)',
      driveable: 'Vehicle remains driveable (cosmetic / minor damage) — Standard queue',
    },
    severity: 'Detected severity',
    confidence: 'Confidence',
    priority: 'Staff queue priority',
    estRange: 'Indicative repair / refund range',
    repairEstimateLabel: 'Estimated workshop repair cost (Algeria)',
    gamRefundLabel: 'Estimated GAM payout',
    franchiseLabel: 'Indicative deductible',
    ceilingLabel: 'Policy ceiling',
    valeurVenaleCap: 'Market value (valeur vénale by expert)',
    capAppliedBadge: 'Contract ceiling reached',
    totalLossAlert:
      'Possible total loss (perte totale): GAM expert must compare repair cost against the vehicle’s valeur vénale.',
    coverageNotes: {
      all_risks:
        'All-Risks coverage: indemnified up to expert-assessed valeur vénale (minus any applicable parts depreciation / vétusté).',
      intermediate_damage:
        'Intermediate damage pack capped per policy schedule (Conditions Particulières).',
      collision_third_party:
        'Collision cover: valid only with an identified third party (contractual cap applied).',
      rc_glass:
        'RC + Glass only: direct cover limited to shattered glass if at fault; full repair recoverable via opposing insurer (recours) if not at fault.',
      rc_only:
        'Third-Party Liability (RC) only: 0 DZD own-vehicle cover if at fault; full repair recoverable via recours if third party is at fault.',
    },
    estDisclaimer:
      'Advisory estimate (Algeria market tariff · Ordonnance 95-07) · Final valuation belongs exclusively to the certified GAM expert.',
    pendingValuation: 'Manual staff check required before estimate',
    detectedParts: 'Detected damage regions',
    noBoxes: 'No localized bounding boxes returned',
    areaAffected: 'Affected visual area',
    qualityWarn: 'Photo quality warning: human verification recommended.',
    scheduleTitle: 'GAM Claims Engineer Inspection',
    suggestedDate: 'Suggested date (Algeria SLA)',
    inspectionDate: 'Confirmed inspection date',
    engineerName: 'Assigned GAM engineer',
    engineerPlaceholder: 'e.g. Eng. K. Benali',
    overrideLabel: 'Human severity override (optional)',
    overrideNone: 'Keep AI result',
    notesLabel: 'Notes for customer / engineer',
    notesPlaceholder: 'e.g. Bring vehicle registration and accident report.',
    confirmBtn: 'Confirm engineer appointment',
    saving: 'Saving…',
    confirmedBadge: (d) => `Inspection confirmed: ${d}`,
    savedOk: 'Engineer inspection confirmed and customer notified.',
    sevLabels: {
      no_damage: 'No visible damage',
      minor: 'Minor',
      moderate: 'Moderate',
      severe: 'Severe',
      manual_review: 'Manual review required',
    },
    prioLabels: {
      urgent: 'URGENT (Top Priority)',
      high: 'HIGH',
      normal: 'NORMAL',
      low: 'LOW',
      manual_review: 'MANUAL CHECK',
    },
    partLabels: {
      dent: 'Dent',
      scratch: 'Scratch',
      crack: 'Crack',
      shattered_glass: 'Shattered glass',
      broken_lamp: 'Broken lamp',
      flat_tire: 'Flat tire',
    },
    slaText: (h) => `Target SLA: ${h}h`,
  },
  ar: {
    sectionTitle: 'فرز الأضرار بالذكاء الاصطناعي وأولوية الخبرة',
    sectionSub:
      'تحليل CNN لشدة الحادث ومناطق الضرر متبوعاً بتقدير استرشادي منفصل وجدولة أسرع لخبير GAM.',
    selectPhoto: 'صورة الحادث للتحليل',
    noImageDocs:
      'لا توجد صورة مرفقة (JPG/PNG/WEBP) لتشغيل تحليل CNN بعد. يمكنك برمجة موعد الخبير يدوياً.',
    runBtn: 'تشغيل تحليل CNN للأضرار',
    running: 'جارٍ التحليل بالذكاء الاصطناعي…',
    rerunBtn: 'تحليل الصورة المحددة',
    analyzeAllBtn: (n) => `تحليل جميع الصور (${n} زوايا)`,
    multiAngleTitle: (n) => `ملخص التحليل متعدد الزوايا (${n} صور)`,
    angleBoxes: (n) => `${n} منطقة ضرر`,
    primaryAngleTag: 'الزاوية الرئيسية',
    driveabilityLabels: {
      immobilized: 'المركبة غير صالحة للسير (ضرر حرج للسلامة) — أولوية عاجلة خلال 24 ساعة',
      restricted: 'قيد سلامة (مصباح مكسور) — أولوية مرتفعة خلال 48 ساعة',
      driveable: 'المركبة صالحة للسير (أضرار سطحية / خفيفة) — معالجة عادية',
    },
    severity: 'شدة الضرر المكتشفة',
    confidence: 'نسبة الثقة',
    priority: 'أولوية المعالجة',
    estRange: 'النطاق التقديري للتعويض / الإصلاح',
    repairEstimateLabel: 'التكلفة التقديرية للإصلاح (السوق الجزائري)',
    gamRefundLabel: 'التعويض التقديري من GAM',
    franchiseLabel: 'الاقتطاع التعاقدي (Franchise)',
    ceilingLabel: 'سقف التغطية',
    valeurVenaleCap: 'القيمة السوقية (تقدير الخبير)',
    capAppliedBadge: 'تم بلوغ سقف العقد',
    totalLossAlert:
      'تنبيه خسارة كلية محتملة: يجب على خبير GAM مقارنة تكلفة الإصلاح بالقيمة السوقية للمركبة.',
    coverageNotes: {
      all_risks:
        'تغطية شاملة (جميع الأخطار): تعويض يصل إلى القيمة السوقية للمركبة (بعد خصم نسبة الاستهلاك عند الاقتضاء).',
      intermediate_damage:
        'تغطية أضرار متوسطة خاضعة للسقف والاقتطاع المحددين في الشروط الخاصة للعقد.',
      collision_third_party:
        'أضرار التصادم: تُطبق فقط عند التصادم مع طرف ثالث محدد الهوية (مع تطبيق السقف التعاقدي).',
      rc_glass:
        'مسؤولية مدنية + كسر الزجاج: التغطية المباشرة تقتصر على الزجاج في حالة الخطأ؛ يُعوّض الإصلاح الكامل عبر الرجوع على التأمين المنافس عند عدم المسؤولية.',
      rc_only:
        'مسؤولية مدنية فقط: 0 دج للسيارة المؤمنة في حالة الخطأ (تغطي الغير فقط)؛ يُعوّض الإصلاح الكامل عبر الرجوع عند مسؤولية الطرف الآخر.',
    },
    estDisclaimer:
      'تقدير استرشادي (مرجع السوق الجزائري · الأمر 95-07) · التقييم النهائي يعود حصرياً لخبير السيارات المعتمد لدى GAM.',
    pendingValuation: 'مراجعة بشرية مطلوبة قبل التقدير',
    detectedParts: 'الأضرار المرصودة في الصورة',
    noBoxes: 'لا توجد مربعات ضرر إضافية محددة',
    areaAffected: 'المساحة البصرية المتضررة',
    qualityWarn: 'تنبيه جودة الصورة: يُنصح بالمراجعة البشرية.',
    scheduleTitle: 'موعد خبير السيارات لدى GAM',
    suggestedDate: 'التاريخ المقترح (حسب الأولوية)',
    inspectionDate: 'تاريخ الخبرة المؤكد',
    engineerName: 'اسم خبير GAM المكلف',
    engineerPlaceholder: 'مثال: المهندس ك. بن علي',
    overrideLabel: 'تعديل بشري للشدة (اختياري)',
    overrideNone: 'الإبقاء على نتيجة الذكاء الاصطناعي',
    notesLabel: 'تعليمات للزبون أو الخبير',
    notesPlaceholder: 'مثال: إحضار البطاقة الرمادية ومحضر المعاينة إلى الوكالة.',
    confirmBtn: 'تأكيد موعد الخبير وإشعار الزبون',
    saving: 'جارٍ الحفظ…',
    confirmedBadge: (d) => `موعد الخبرة مؤكد: ${d}`,
    savedOk: 'تم تأكيد موعد الخبرة وإرسال إشعار للزبون.',
    sevLabels: {
      no_damage: 'لا يوجد ضرر ظاهر',
      minor: 'خفيف',
      moderate: 'متوسط',
      severe: 'شديد',
      manual_review: 'مراجعة يدوية مطلوبة',
    },
    prioLabels: {
      urgent: 'عاجل (أولوية قصوى)',
      high: 'مرتفعة',
      normal: 'عادية',
      low: 'منخفضة',
      manual_review: 'مراجعة يدوية',
    },
    partLabels: {
      dent: 'انبعاج في الهيكل',
      scratch: 'خدش',
      crack: 'تشقق',
      shattered_glass: 'زجاج محطم',
      broken_lamp: 'مصباح مكسور',
      flat_tire: 'إطار مثقوب',
    },
    slaText: (h) => `المهلة المستهدفة: ${h} ساعة`,
  },
}

const PRIORITY_STYLE: Record<PriorityLevel, string> = {
  urgent: 'border-red-300 bg-red-50 text-red-800',
  high: 'border-amber-300 bg-amber-50 text-amber-800',
  normal: 'border-[#C8DFC8] bg-[#EFF7ED] text-[#176B3A]',
  low: 'border-[#DCE4DC] bg-[#F4F6F2] text-[#526258]',
  manual_review: 'border-slate-300 bg-slate-100 text-slate-700',
}

const BOX_COLORS: Record<string, string> = {
  shattered_glass: '#DC2626',
  broken_lamp: '#EA580C',
  dent: '#D97706',
  crack: '#7C3AED',
  flat_tire: '#2563EB',
  scratch: '#16A34A',
}

export default function AiTriagePanel({
  declarationId,
  documents,
  initialAssessment,
}: {
  declarationId: string
  documents: DocOption[]
  initialAssessment: StaffAiAssessment | null
}) {
  const { locale } = useLanguage()
  const ui = LABELS[locale]
  const router = useRouter()

  const imageDocs = documents.filter((d) =>
    IMAGE_MIMES.has((d.mime_type || '').toLowerCase())
  )

  const [selectedDocId, setSelectedDocId] = useState<string>(
    initialAssessment?.document_id &&
      imageDocs.some((d) => d.document_id === initialAssessment.document_id)
      ? initialAssessment.document_id
      : imageDocs[0]?.document_id || ''
  )
  const [assessment, setAssessment] = useState<StaffAiAssessment | null>(
    initialAssessment
  )
  const [runningAi, setRunningAi] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  const [confirmedDate, setConfirmedDate] = useState<string>(
    initialAssessment?.confirmed_engineer_date ||
      initialAssessment?.suggested_engineer_date ||
      ''
  )
  const [engineerName, setEngineerName] = useState<string>(
    initialAssessment?.assigned_engineer_name || ''
  )
  const [overrideSeverity, setOverrideSeverity] = useState<string>(
    initialAssessment?.staff_override_severity || ''
  )
  const [notes, setNotes] = useState<string>(
    initialAssessment?.engineer_notes || ''
  )
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [scheduleMsg, setScheduleMsg] = useState<string | null>(null)
  const [scheduleErr, setScheduleErr] = useState<string | null>(null)

  const activeDoc =
    imageDocs.find((d) => d.document_id === (assessment?.document_id || selectedDocId)) ||
    imageDocs[0] ||
    null

  async function handleRunAi(analyzeAll = false) {
    if (!analyzeAll && !selectedDocId) return
    setRunningAi(true)
    setAiError(null)
    try {
      const res = await fetch('/api/ai/damage-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          analyzeAll
            ? { declarationId, analyzeAll: true }
            : { declarationId, documentId: selectedDocId }
        ),
      })
      const data = await res.json()
      if (!res.ok) {
        setAiError(data.error || 'AI assessment failed')
      } else if (data.assessment) {
        const nextAssessment = data.assessment as StaffAiAssessment
        setAssessment(nextAssessment)
        if (nextAssessment.document_id) {
          setSelectedDocId(nextAssessment.document_id)
        }
        if (nextAssessment.suggested_engineer_date) {
          setConfirmedDate(
            nextAssessment.confirmed_engineer_date ||
              nextAssessment.suggested_engineer_date
          )
        }
        router.refresh()
      }
    } catch {
      setAiError('Network error while calling AI assessment endpoint.')
    } finally {
      setRunningAi(false)
    }
  }

  async function handleScheduleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!confirmedDate) return
    setSavingSchedule(true)
    setScheduleMsg(null)
    setScheduleErr(null)
    try {
      const res = await fetch('/api/ai/schedule-engineer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          declarationId,
          confirmedDate,
          engineerName,
          notes,
          overrideSeverity: overrideSeverity || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setScheduleErr(data.error || 'Unable to confirm appointment')
      } else {
        if (data.assessment) {
          setAssessment(data.assessment as StaffAiAssessment)
        }
        setScheduleMsg(ui.savedOk)
        router.refresh()
      }
    } catch {
      setScheduleErr('Network error while scheduling appointment.')
    } finally {
      setSavingSchedule(false)
    }
  }

  const effectiveSev = (assessment?.staff_override_severity ||
    assessment?.severity_level) as DamageSeverity | undefined

  const angleSummaries = Array.isArray(
    assessment?.probabilities?._angle_summaries
  )
    ? (assessment?.probabilities?._angle_summaries as AngleSummary[])
    : []

  const rawDriveability = assessment?.probabilities?._driveability_status
  const driveabilityStatus: 'immobilized' | 'restricted' | 'driveable' | null =
    rawDriveability === 'immobilized' ||
    rawDriveability === 'restricted' ||
    rawDriveability === 'driveable'
      ? rawDriveability
      : null

  const rawBreakdown = assessment?.probabilities?._pricing_breakdown
  const pricingBreakdown: PricingBreakdown | null =
    rawBreakdown &&
    typeof rawBreakdown === 'object' &&
    'repair_cost_min_dzd' in rawBreakdown
      ? (rawBreakdown as PricingBreakdown)
      : null

  return (
    <section className="mt-5 border border-[#CFE0D2] bg-[#F7FAF7] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCE8DE] pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#174B2D]">
            <ScanSearch className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
            <span>{ui.sectionTitle}</span>
          </h3>
          <p className="mt-1 text-xs text-[#617266]">{ui.sectionSub}</p>
        </div>

        {assessment && (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 border px-2.5 py-1 text-xs font-bold ${PRIORITY_STYLE[assessment.priority_level]}`}
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {ui.prioLabels[assessment.priority_level]} ·{' '}
                {assessment.priority_score}/100
              </span>
            </span>
            {assessment.confirmed_engineer_date && (
              <span className="inline-flex items-center gap-1 border border-[#176B3A] bg-[#176B3A] px-2.5 py-1 text-xs font-semibold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.confirmedBadge(assessment.confirmed_engineer_date)}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Photo selection & CNN Run controls */}
      <div className="mt-4">
        {imageDocs.length === 0 ? (
          <p className="text-xs text-[#718075]">{ui.noImageDocs}</p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="block text-xs font-semibold text-[#26392D]">
                {ui.selectPhoto}
              </label>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
              >
                {imageDocs.map((doc) => (
                  <option key={doc.document_id} value={doc.document_id}>
                    {doc.document_type} — {doc.file_name}
                  </option>
                ))}
              </select>
            </div>
            {imageDocs.length >= 2 && (
              <button
                type="button"
                onClick={() => handleRunAi(true)}
                disabled={runningAi}
                className="inline-flex min-h-[38px] items-center gap-2 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-60"
              >
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {runningAi ? ui.running : ui.analyzeAllBtn(imageDocs.length)}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleRunAi(false)}
              disabled={runningAi || !selectedDocId}
              className={`inline-flex min-h-[38px] items-center gap-2 px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                imageDocs.length >= 2
                  ? 'border border-[#176B3A] bg-white text-[#176B3A] hover:bg-[#EFF7ED]'
                  : 'bg-[#176B3A] text-white hover:bg-[#174B2D]'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${runningAi ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {runningAi
                  ? ui.running
                  : assessment
                    ? ui.rerunBtn
                    : ui.runBtn}
              </span>
            </button>
          </div>
        )}

        {aiError && (
          <div className="mt-3 flex items-start gap-2 border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{aiError}</span>
          </div>
        )}
      </div>

      {/* CNN Results + Visual Bounding Box Overlay */}
      {assessment && (
        <div className="mt-4 space-y-3">
          {driveabilityStatus && (
            <div
              className={`flex items-center gap-2 border px-3 py-2 text-xs font-semibold ${
                driveabilityStatus === 'immobilized'
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : driveabilityStatus === 'restricted'
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-[#C8DFC8] bg-[#EFF7ED] text-[#174B2D]'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ui.driveabilityLabels[driveabilityStatus]}</span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr] xl:grid-cols-[1.15fr_1fr]">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="border border-[#DCE4DC] bg-white p-3">
                <p className="text-[11px] font-semibold uppercase text-[#718075]">
                  {ui.severity}
                </p>
                <p className="mt-1 text-base font-bold text-[#174B2D]">
                  {effectiveSev ? ui.sevLabels[effectiveSev] : assessment.severity_level}
                </p>
                <p className="mt-0.5 text-xs text-[#617266]">
                  {ui.confidence}:{' '}
                  <strong>{Math.round(Number(assessment.confidence) * 100)}%</strong> ·{' '}
                  {ui.slaText(assessment.recommended_sla_hours)}
                </p>
              </div>

              <div className="border border-[#E8DCA8] bg-[#FBF8EB] p-3">
                {pricingBreakdown ? (
                  <div className="space-y-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-[#617266]">
                        {ui.repairEstimateLabel}
                        {pricingBreakdown.vehicle_make
                          ? ` · ${pricingBreakdown.vehicle_make}`
                          : ''}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#17251C]">
                        {formatDzd(pricingBreakdown.repair_cost_min_dzd, locale)} –{' '}
                        {formatDzd(pricingBreakdown.repair_cost_max_dzd, locale)}
                      </p>
                    </div>

                    <div className="border-t border-[#E8DCA8] pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="text-[11px] font-semibold uppercase text-[#80691C]">
                          {ui.gamRefundLabel} ({pricingBreakdown.policy_pack_label})
                        </p>
                        {pricingBreakdown.cap_applied && (
                          <span className="border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            {ui.capAppliedBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-base font-bold text-[#174B2D]">
                        {pricingBreakdown.estimated_refund_min_dzd ===
                        pricingBreakdown.estimated_refund_max_dzd
                          ? formatDzd(
                              pricingBreakdown.estimated_refund_max_dzd,
                              locale
                            )
                          : `${formatDzd(pricingBreakdown.estimated_refund_min_dzd, locale)} – ${formatDzd(pricingBreakdown.estimated_refund_max_dzd, locale)}`}
                      </p>
                      <p className="mt-1 text-[11px] text-[#526258]">
                        {ui.franchiseLabel}:{' '}
                        <strong>
                          {formatDzd(pricingBreakdown.franchise_dzd, locale)}
                        </strong>{' '}
                        · {ui.ceilingLabel}:{' '}
                        <strong>
                          {pricingBreakdown.ceiling_dzd === null
                            ? ui.valeurVenaleCap
                            : formatDzd(pricingBreakdown.ceiling_dzd, locale)}
                        </strong>
                      </p>
                      <p className="mt-1 text-[11px] leading-4 text-[#736120]">
                        {ui.coverageNotes[pricingBreakdown.coverage_type]}
                      </p>
                    </div>

                    {pricingBreakdown.possible_total_loss && (
                      <div className="border border-red-300 bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-800">
                        {ui.totalLossAlert}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="text-[11px] font-semibold uppercase text-[#80691C]">
                      {ui.estRange}
                    </p>
                    {assessment.estimated_refund_min_dzd !== null &&
                    assessment.estimated_refund_max_dzd !== null ? (
                      <p className="mt-1 text-base font-bold text-[#174B2D]">
                        {formatDzd(assessment.estimated_refund_min_dzd, locale)} –{' '}
                        {formatDzd(assessment.estimated_refund_max_dzd, locale)}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs font-semibold text-[#80691C]">
                        {ui.pendingValuation}
                      </p>
                    )}
                  </>
                )}
                <p className="mt-1.5 text-[10px] leading-4 text-[#736120]">
                  {ui.estDisclaimer}
                </p>
              </div>
            </div>

            {!assessment.image_quality_ok && (
              <div className="border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                {ui.qualityWarn}
              </div>
            )}

            {/* Detected CarDD damage chips */}
            <div className="border border-[#DCE4DC] bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#174B2D]">
                  {ui.detectedParts}
                </p>
                <span className="text-[11px] text-[#718075]">
                  {ui.areaAffected}: {assessment.affected_area_pct}%
                </span>
              </div>
              {assessment.detections && assessment.detections.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {assessment.detections.map((det, idx) => (
                    <span
                      key={`${det.label}-${idx}`}
                      className="inline-flex items-center gap-1 border border-[#DCE4DC] bg-[#FAFBF9] px-2 py-0.5 text-[11px] font-semibold text-[#17251C]"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: BOX_COLORS[det.label] || '#176B3A',
                        }}
                      />
                      <span>
                        {ui.partLabels[det.label] || det.label} (
                        {Math.round(det.confidence * 100)}%)
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-[#89958C]">{ui.noBoxes}</p>
              )}
            </div>

            {/* Multi-angle fusion breakdown when 2+ photos were analyzed */}
            {angleSummaries.length >= 2 && (
              <div className="border border-[#CFE0D2] bg-white p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#174B2D]">
                  <Images className="h-3.5 w-3.5 text-[#176B3A]" aria-hidden="true" />
                  <span>{ui.multiAngleTitle(angleSummaries.length)}</span>
                </p>
                <div className="mt-2 space-y-1.5">
                  {angleSummaries.map((ang) => {
                    const isPrimary = ang.document_id === assessment.document_id
                    return (
                      <div
                        key={ang.document_id}
                        className={`flex flex-wrap items-center justify-between gap-2 border px-2.5 py-1.5 text-[11px] ${
                          isPrimary
                            ? 'border-[#176B3A] bg-[#EFF7ED]'
                            : 'border-[#E5EBE5] bg-[#FAFBF9]'
                        }`}
                      >
                        <span className="font-semibold text-[#17251C]">
                          {ang.file_name}
                          {isPrimary && (
                            <span className="ms-1.5 text-[10px] font-bold uppercase text-[#176B3A]">
                              · {ui.primaryAngleTag}
                            </span>
                          )}
                        </span>
                        <span className="text-[#526258]">
                          {ui.sevLabels[ang.severity]} ({Math.round(ang.confidence * 100)}%) ·{' '}
                          {ui.angleBoxes(ang.detections_count)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Photo preview with pixel-aligned SVG bounding-box overlay */}
          {activeDoc?.download_url && (
            <div className="flex items-center justify-center border border-[#DCE4DC] bg-[#101913] p-2">
              <div className="relative inline-block max-w-full leading-none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeDoc.download_url}
                  alt={activeDoc.file_name}
                  className="block max-h-80 w-auto max-w-full"
                />
                {assessment.detections && assessment.detections.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {assessment.detections.map((det, i) => {
                      const [x1, y1, x2, y2] = det.bbox_norm
                      const color = BOX_COLORS[det.label] || '#176B3A'
                      const bx = x1 * 100
                      const by = y1 * 100
                      const bw = Math.max(1, (x2 - x1) * 100)
                      const bh = Math.max(1, (y2 - y1) * 100)
                      return (
                        <g key={`box-${i}`}>
                          <rect
                            x={bx}
                            y={by}
                            width={bw}
                            height={bh}
                            fill={color}
                            fillOpacity="0.12"
                            stroke={color}
                            strokeWidth="0.9"
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      )
                    })}
                  </svg>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {/* Engineer Inspection Scheduling Form */}
      <form
        onSubmit={handleScheduleSubmit}
        className="mt-4 border-t border-[#DCE8DE] pt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#174B2D]">
            <CalendarClock className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
            <span>{ui.scheduleTitle}</span>
          </h4>
          {assessment?.suggested_engineer_date && (
            <span className="text-xs font-semibold text-[#176B3A]">
              {ui.suggestedDate}: {assessment.suggested_engineer_date}
            </span>
          )}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#26392D]">
              {ui.inspectionDate}
            </label>
            <input
              type="date"
              required
              value={confirmedDate}
              onChange={(e) => setConfirmedDate(e.target.value)}
              className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26392D]">
              {ui.engineerName}
            </label>
            <input
              type="text"
              value={engineerName}
              onChange={(e) => setEngineerName(e.target.value)}
              placeholder={ui.engineerPlaceholder}
              className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26392D]">
              {ui.overrideLabel}
            </label>
            <select
              value={overrideSeverity}
              onChange={(e) => setOverrideSeverity(e.target.value)}
              className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
            >
              <option value="">{ui.overrideNone}</option>
              <option value="no_damage">{ui.sevLabels.no_damage}</option>
              <option value="minor">{ui.sevLabels.minor}</option>
              <option value="moderate">{ui.sevLabels.moderate}</option>
              <option value="severe">{ui.sevLabels.severe}</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="block text-xs font-semibold text-[#26392D]">
              {ui.notesLabel}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={ui.notesPlaceholder}
              className="mt-1 w-full border border-[#DCE4DC] bg-white px-3 py-2 text-xs text-[#17251C]"
            />
          </div>
          <button
            type="submit"
            disabled={savingSchedule || !confirmedDate}
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#174B2D] bg-[#174B2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#176B3A] disabled:opacity-60"
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savingSchedule ? ui.saving : ui.confirmBtn}</span>
          </button>
        </div>

        {scheduleMsg && (
          <p className="mt-2 text-xs font-semibold text-[#176B3A]">
            {scheduleMsg}
          </p>
        )}
        {scheduleErr && (
          <p className="mt-2 text-xs font-semibold text-red-700">
            {scheduleErr}
          </p>
        )}
      </form>
    </section>
  )
}
