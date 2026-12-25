'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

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

function getDaysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  const now = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.round((target - today) / (1000 * 60 * 60 * 24))
}

function VehicleCard({ entry }: { entry: VehicleLogbookEntry }) {
  const router = useRouter()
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

    setMessage('Carnet d’entretien enregistré avec succès.')
    router.refresh()
  }

  return (
    <article className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            Contrat Automobile · {entry.policy_number}
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#174B2D]">
            {[entry.vehicle_make, entry.vehicle_model]
              .filter(Boolean)
              .join(' ') || 'Véhicule assuré'}
          </h2>
          <p className="mt-1 text-xs text-[#718075]">
            Immatriculation : {entry.vehicle_registration || 'Non renseignée'}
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
                ? `Vidange dépassée de ${Math.abs(remainingOilKm)} km`
                : `Prochaine vidange dans ${remainingOilKm.toLocaleString('fr-FR')} km`}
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
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {techDaysLeft < 0
                  ? `Contrôle technique expiré (${Math.abs(techDaysLeft)}j)`
                  : techDaysLeft <= 15
                    ? `Contrôle technique dans ${techDaysLeft} jour(s)`
                    : `Contrôle technique valide (${techDaysLeft}j)`}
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
        {/* Vidange */}
        <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#174B2D]">
            1. Suivi vidange
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                Date dernière vidange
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
                Kilométrage dernière vidange
              </label>
              <input
                type="number"
                min={0}
                value={lastOilKm}
                onChange={(e) => setLastOilKm(e.target.value)}
                placeholder="Ex. 65000"
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#59685E]">
                Vidange chaque (km)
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
                Kilométrage actuel
              </label>
              <input
                type="number"
                min={0}
                value={currentKm}
                onChange={(e) => setCurrentKm(e.target.value)}
                placeholder="Ex. 72400"
                className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Contrôle technique, pneus, filtre à air */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              2. Contrôle technique
            </h3>
            <p className="mt-1 text-[11px] text-[#718075]">
              Alerte automatique 15 jours avant expiration.
            </p>
            <input
              type="date"
              value={techExpiry}
              onChange={(e) => setTechExpiry(e.target.value)}
              className="mt-3 w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              3. Changement de pneus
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
                placeholder="Km à l’installation"
                className="w-full border border-[#D5DED6] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="border border-[#E5EBE5] bg-[#FAFBF9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              4. Filtre à air
            </h3>
            <p className="mt-1 text-[11px] text-[#718075]">
              Date du dernier changement.
            </p>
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
          className="bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : 'Enregistrer le carnet d’entretien'}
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
  if (entries.length === 0) {
    return (
      <div className="border border-[#DCE4DC] bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-[#174B2D]">
          Aucun contrat Automobile lié
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#718075]">
          Conformément aux règles métier GAM, le carnet d’entretien du véhicule
          est disponible exclusivement pour les contrats de branche{' '}
          <strong>Automobile</strong>. Si vous détenez un contrat Automobile,
          vous pouvez l’associer depuis votre tableau de bord (« Ajouter un autre
          contrat »).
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
