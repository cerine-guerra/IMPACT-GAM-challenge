'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

export type VehicleLogbookEntry = {
  policy_id: string
  policy_number: string
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_registration: string | null
  last_oil_change_date: string | null
  last_oil_change_km: number | null
  oil_change_interval_km: number | null
  current_km: number | null
  technical_inspection_expiry: string | null
  last_tire_change_date: string | null
  last_tire_change_km: number | null
  last_air_filter_date: string | null
  updated_at: string | null
}

const COPY: Record<
  Locale,
  {
    autoPolicy: string
    insuredVehicle: string
    registration: string
    notProvided: string
    oilOverdue: (km: string) => string
    oilNextIn: (km: string) => string
    techExpired: (d: number) => string
    techSoon: (d: number) => string
    techValid: (d: number) => string
    savedOk: string
    secOil: string
    lastOilDate: string
    lastOilKm: string
    oilEveryKm: string
    currentKm: string
    oilKmPlaceholder: string
    curKmPlaceholder: string
    secTech: string
    techHint: string
    secTires: string
    tireKmPlaceholder: string
    secAir: string
    airHint: string
    saving: string
    saveBtn: string
    emptyTitle: string
    emptyDesc: string
  }
> = {
  fr: {
    autoPolicy: 'Contrat Automobile',
    insuredVehicle: 'Véhicule assuré',
    registration: 'Immatriculation',
    notProvided: 'Non renseignée',
    oilOverdue: (km) => `Vidange dépassée de ${km} km`,
    oilNextIn: (km) => `Prochaine vidange dans ${km} km`,
    techExpired: (d) => `Contrôle technique expiré (${d} j)`,
    techSoon: (d) => `Contrôle technique dans ${d} jour(s)`,
    techValid: (d) => `Contrôle technique valide (${d} j)`,
    savedOk: 'Carnet d’entretien enregistré avec succès.',
    secOil: '1. Suivi vidange',
    lastOilDate: 'Date dernière vidange',
    lastOilKm: 'Kilométrage dernière vidange',
    oilEveryKm: 'Vidange chaque (km)',
    currentKm: 'Kilométrage actuel',
    oilKmPlaceholder: 'Ex. 65000',
    curKmPlaceholder: 'Ex. 72400',
    secTech: '2. Contrôle technique',
    techHint: 'Alerte automatique 15 jours avant expiration.',
    secTires: '3. Changement de pneus',
    tireKmPlaceholder: 'Km à l’installation',
    secAir: '4. Filtre à air',
    airHint: 'Date du dernier changement.',
    saving: 'Enregistrement...',
    saveBtn: 'Enregistrer le carnet d’entretien',
    emptyTitle: 'Aucun contrat Automobile lié',
    emptyDesc:
      'Conformément aux règles métier GAM, le carnet d’entretien du véhicule est disponible exclusivement pour les contrats de branche Automobile. Si vous détenez un contrat Automobile, vous pouvez l’associer depuis votre tableau de bord (« Ajouter un autre contrat »).',
  },
  en: {
    autoPolicy: 'Auto Policy',
    insuredVehicle: 'Insured vehicle',
    registration: 'License plate',
    notProvided: 'Not provided',
    oilOverdue: (km) => `Oil change overdue by ${km} km`,
    oilNextIn: (km) => `Next oil change in ${km} km`,
    techExpired: (d) => `Technical inspection expired (${d}d ago)`,
    techSoon: (d) => `Technical inspection due in ${d} day(s)`,
    techValid: (d) => `Technical inspection valid (${d}d left)`,
    savedOk: 'Vehicle maintenance logbook saved successfully.',
    secOil: '1. Oil change tracker',
    lastOilDate: 'Last oil change date',
    lastOilKm: 'Last oil change mileage',
    oilEveryKm: 'Oil change interval (km)',
    currentKm: 'Current mileage',
    oilKmPlaceholder: 'E.g. 65000',
    curKmPlaceholder: 'E.g. 72400',
    secTech: '2. Technical inspection',
    techHint: 'Automatic alert 15 days before expiry.',
    secTires: '3. Tire replacement',
    tireKmPlaceholder: 'Mileage at installation',
    secAir: '4. Air filter',
    airHint: 'Date of last replacement.',
    saving: 'Saving...',
    saveBtn: 'Save maintenance logbook',
    emptyTitle: 'No Auto policy linked',
    emptyDesc:
      'Per GAM business rules, the vehicle maintenance logbook is available exclusively for Auto insurance policies. If you hold a GAM Auto policy, link it from your dashboard ("Add another policy").',
  },
  ar: {
    autoPolicy: 'عقد تأمين السيارات',
    insuredVehicle: 'المركبة المؤمّنة',
    registration: 'رقم التسجيل',
    notProvided: 'غير محدد',
    oilOverdue: (km) => `تأخر تغيير الزيت بـ ${km} كم`,
    oilNextIn: (km) => `تغيير الزيت القادم بعد ${km} كم`,
    techExpired: (d) => `انتهت صلاحية المراقبة التقنية (منذ ${d} يوم)`,
    techSoon: (d) => `المراقبة التقنية خلال ${d} يوم`,
    techValid: (d) => `المراقبة التقنية سارية (${d} يوم متبقٍ)`,
    savedOk: 'تم حفظ دفتر صيانة المركبة بنجاح.',
    secOil: '1. متابعة تغيير الزيت',
    lastOilDate: 'تاريخ آخر تغيير للزيت',
    lastOilKm: 'عداد الكيلومترات عند آخر تغيير',
    oilEveryKm: 'تغيير الزيت كل (كم)',
    currentKm: 'عداد الكيلومترات الحالي',
    oilKmPlaceholder: 'مثال: 65000',
    curKmPlaceholder: 'مثال: 72400',
    secTech: '2. المراقبة التقنية',
    techHint: 'تنبيه تلقائي قبل 15 يوماً من انتهاء الصلاحية.',
    secTires: '3. تغيير الإطارات',
    tireKmPlaceholder: 'الكيلومترات عند التركيب',
    secAir: '4. فلتر الهواء',
    airHint: 'تاريخ آخر تغيير.',
    saving: 'جاري الحفظ...',
    saveBtn: 'حفظ دفتر الصيانة',
    emptyTitle: 'لا يوجد عقد تأمين سيارات مرتبط',
    emptyDesc:
      'وفقاً لقواعد GAM، يتوفر دفتر صيانة المركبة حصرياً لعقود تأمين السيارات. إذا كنت تملك عقد سيارات، يمكنك ربطه من لوحة التحكم ("ربط عقد آخر").',
  },
}

function getDaysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  const now = new Date()
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  )
  return Math.round((target - today) / (1000 * 60 * 60 * 24))
}

function VehicleCard({ entry }: { entry: VehicleLogbookEntry }) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const dateLocale = getDateLocale(locale)

  const [lastOilDate, setLastOilDate] = useState(
    entry.last_oil_change_date || ''
  )
  const [lastOilKm, setLastOilKm] = useState(
    entry.last_oil_change_km?.toString() || ''
  )
  const [oilInterval, setOilInterval] = useState(
    (entry.oil_change_interval_km || 10000).toString()
  )
  const [currentKm, setCurrentKm] = useState(
    entry.current_km?.toString() || ''
  )
  const [techExpiry, setTechExpiry] = useState(
    entry.technical_inspection_expiry || ''
  )
  const [tireDate, setTireDate] = useState(entry.last_tire_change_date || '')
  const [tireKm, setTireKm] = useState(
    entry.last_tire_change_km?.toString() || ''
  )
  const [airFilterDate, setAirFilterDate] = useState(
    entry.last_air_filter_date || ''
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const nextOilKm =
    lastOilKm && oilInterval ? Number(lastOilKm) + Number(oilInterval) : null
  const remainingOilKm =
    nextOilKm !== null && currentKm ? nextOilKm - Number(currentKm) : null
  const techDaysLeft = getDaysUntil(techExpiry || null)

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('upsert_vehicle_logbook', {
      p_policy_id: entry.policy_id,
      p_last_oil_change_date: lastOilDate || null,
      p_last_oil_change_km: lastOilKm ? Number(lastOilKm) : null,
      p_oil_change_interval_km: oilInterval ? Number(oilInterval) : 10000,
      p_current_km: currentKm ? Number(currentKm) : null,
      p_technical_inspection_expiry: techExpiry || null,
      p_last_tire_change_date: tireDate || null,
      p_last_tire_change_km: tireKm ? Number(tireKm) : null,
      p_last_air_filter_date: airFilterDate || null,
    })

    setSaving(false)

    if (rpcError) {
      setError(rpcError.message)
      return
    }

    setMessage(c.savedOk)
    router.refresh()
  }

  return (
    <article className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            {c.autoPolicy} · {entry.policy_number}
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
            {[entry.vehicle_make, entry.vehicle_model]
              .filter(Boolean)
              .join(' ') || c.insuredVehicle}
          </h2>
          <p className="mt-1 text-xs text-[#718075]">
            {c.registration}: {entry.vehicle_registration || c.notProvided}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {remainingOilKm !== null && (
            <span
              className={`border px-3 py-1.5 text-xs font-semibold ${
                remainingOilKm <= 1000
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
              }`}
            >
              {remainingOilKm <= 0
                ? c.oilOverdue(Math.abs(remainingOilKm).toLocaleString(dateLocale))
                : c.oilNextIn(remainingOilKm.toLocaleString(dateLocale))}
            </span>
          )}

          {techDaysLeft !== null && (
            <span
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                techDaysLeft <= 15
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
              }`}
            >
              {techDaysLeft <= 15 && (
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {techDaysLeft < 0
                  ? c.techExpired(Math.abs(techDaysLeft))
                  : techDaysLeft <= 15
                    ? c.techSoon(techDaysLeft)
                    : c.techValid(techDaysLeft)}
              </span>
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mt-4 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#176B3A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="mt-6 space-y-6">
        <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#174B2D]">
            {c.secOil}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                {c.lastOilDate}
              </label>
              <input
                type="date"
                value={lastOilDate}
                onChange={(e) => setLastOilDate(e.target.value)}
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                {c.lastOilKm}
              </label>
              <input
                type="number"
                min={0}
                value={lastOilKm}
                onChange={(e) => setLastOilKm(e.target.value)}
                placeholder={c.oilKmPlaceholder}
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                {c.oilEveryKm}
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={oilInterval}
                onChange={(e) => setOilInterval(e.target.value)}
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                {c.currentKm}
              </label>
              <input
                type="number"
                min={0}
                value={currentKm}
                onChange={(e) => setCurrentKm(e.target.value)}
                placeholder={c.curKmPlaceholder}
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              {c.secTech}
            </h3>
            <p className="mt-1 text-[11px] text-[#718075]">{c.techHint}</p>
            <input
              type="date"
              value={techExpiry}
              onChange={(e) => setTechExpiry(e.target.value)}
              className="mt-3 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              {c.secTires}
            </h3>
            <div className="mt-3 space-y-2">
              <input
                type="date"
                value={tireDate}
                onChange={(e) => setTireDate(e.target.value)}
                className="w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={tireKm}
                onChange={(e) => setTireKm(e.target.value)}
                placeholder={c.tireKmPlaceholder}
                className="w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              {c.secAir}
            </h3>
            <p className="mt-1 text-[11px] text-[#718075]">{c.airHint}</p>
            <input
              type="date"
              value={airFilterDate}
              onChange={(e) => setAirFilterDate(e.target.value)}
              className="mt-3 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-60"
        >
          {saving ? c.saving : c.saveBtn}
        </button>
      </form>
    </article>
  )
}

export default function VehicleLogbookClient({
  entries,
}: {
  entries: VehicleLogbookEntry[]
}) {
  const { locale } = useLanguage()
  const c = COPY[locale]

  if (entries.length === 0) {
    return (
      <div className="border border-[#DCE4DC] bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-[#174B2D]">{c.emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#718075]">
          {c.emptyDesc}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {entries.map((entry) => (
        <VehicleCard key={entry.policy_id} entry={entry} />
      ))}
    </div>
  )
}
