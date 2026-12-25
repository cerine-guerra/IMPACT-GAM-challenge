'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Check, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { recommendPacksForBudget } from '@/lib/gam-data'

export type QuoteRecord = {
  id: string
  quote_number: string
  contract_type: string
  budget_dzd: number
  selected_pack: string
  estimated_premium_dzd: number
  details: Record<string, string>
  status: string
  staff_note: string | null
  created_at: string
}

const CONTRACT_TYPES = [
  'Automobile',
  'Habitation',
  'Voyage',
  'Responsabilité civile',
  'Multirisque professionnelle',
]

const STATUS_META: Record<string, { label: string; cls: string }> = {
  requested: {
    label: 'Demandé — en étude',
    cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
  },
  ready: {
    label: 'Devis prêt',
    cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
  },
  converted: {
    label: 'Souscrit / Abouti',
    cls: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  cancelled: {
    label: 'Annulé',
    cls: 'border-gray-200 bg-gray-100 text-gray-600',
  },
}

export default function QuoteStudio({
  initialQuotes,
}: {
  initialQuotes: QuoteRecord[]
}) {
  const router = useRouter()
  const [quotes, setQuotes] = useState<QuoteRecord[]>(initialQuotes)
  const [contractType, setContractType] = useState('Automobile')
  const [budget, setBudget] = useState('45000')
  const [notes, setNotes] = useState('')
  const [vehicleOrAsset, setVehicleOrAsset] = useState('')
  const [submittingPack, setSubmittingPack] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const numericBudget = Math.max(1000, Number(budget) || 0)
  const recommendations = recommendPacksForBudget(contractType, numericBudget)

  async function requestQuote(
    packName: string,
    estimatedPremiumDzd: number,
    e?: FormEvent
  ) {
    if (e) e.preventDefault()
    setError('')
    setSuccess('')

    if (numericBudget < 1000) {
      setError('Veuillez saisir un budget valide en DZD.')
      return
    }

    setSubmittingPack(packName)
    const supabase = createClient()

    const { data, error: rpcError } = await supabase.rpc('submit_quote', {
      p_contract_type: contractType,
      p_budget_dzd: numericBudget,
      p_selected_pack: packName,
      p_estimated_premium_dzd: estimatedPremiumDzd,
      p_details: {
        asset: vehicleOrAsset.trim(),
        notes: notes.trim(),
      },
    })

    if (rpcError || !data) {
      setError(rpcError?.message || 'Impossible d’enregistrer votre devis.')
      setSubmittingPack(null)
      return
    }

    const { data: refreshed } = await supabase.rpc('get_my_quotes')
    if (Array.isArray(refreshed)) {
      setQuotes(refreshed as QuoteRecord[])
    }

    setSuccess(
      `Votre demande de devis (${contractType} — ${packName}) a été enregistrée. Vous serez notifié dès que le devis définitif sera prêt.`
    )
    setNotes('')
    setVehicleOrAsset('')
    setSubmittingPack(null)
    router.refresh()
  }

  return (
    <div className="space-y-10">
      {/* Budget-first Quote Simulator */}
      <section className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
        <div className="border-b border-[#E5EBE5] pb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            Simulateur budgétaire transparent
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
            Trouvez le pack GAM adapté à votre budget
          </h2>
          <p className="mt-2 text-sm text-[#718075]">
            Indiquez la branche souhaitée et le budget annuel dont vous disposez
            pour comparer les 3 formules les plus pertinentes.
          </p>
          <div className="mt-4 border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-2.5 text-xs text-[#65551D]">
            Barème prototype configurable : les montants affichés sont indicatifs
            et ne constituent pas un tarif contractuel officiel GAM Assurance.
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-[#26392D]">
              Type d’assurance *
            </label>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#176B3A]"
            >
              {CONTRACT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#26392D]">
              Budget annuel disponible (DZD) *
            </label>
            <input
              type="number"
              min={5000}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#26392D]">
              Bien / Véhicule / Destination (facultatif)
            </label>
            <input
              type="text"
              value={vehicleOrAsset}
              onChange={(e) => setVehicleOrAsset(e.target.value)}
              placeholder="Ex. Renault Clio 2022, F3 Alger..."
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-semibold text-[#26392D]">
            Précisions complémentaires (facultatif)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex. Paiement semestriel souhaité, besoin d’assistance..."
            className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
          />
        </div>

        {error && (
          <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#176B3A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        {/* Top 3 Ranked Recommendations */}
        <div className="mt-7 grid gap-5 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <article
              key={rec.packName}
              className={`flex flex-col justify-between border p-5 ${
                rec.rank === 1
                  ? 'border-2 border-[#176B3A] bg-[#F8FBF7]'
                  : 'border-[#DCE4DC] bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 text-xs font-bold uppercase ${
                      rec.rank === 1
                        ? 'bg-[#176B3A] text-white'
                        : 'bg-[#EDF5EC] text-[#174B2D]'
                    }`}
                  >
                    #{rec.rank} Recommandé
                  </span>

                  <span
                    className={`border px-2 py-0.5 text-[11px] font-semibold ${
                      rec.fitsBudget
                        ? 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {rec.fitsBudget
                      ? 'Dans votre budget'
                      : `+${rec.priceGapDzd.toLocaleString('fr-FR')} DA`}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#174B2D]">
                  {rec.packName}
                </h3>

                <p className="mt-2 text-2xl font-black text-[#176B3A]">
                  {rec.annualPremiumDzd.toLocaleString('fr-FR')}{' '}
                  <span className="text-xs font-semibold text-[#718075]">
                    DZD / an (estimé)
                  </span>
                </p>

                <p className="mt-3 text-xs leading-5 text-[#26392D]">
                  {rec.reason}
                </p>

                <ul className="mt-4 space-y-1.5 border-t border-[#E5EBE5] pt-3 text-xs text-[#435449]">
                  {rec.guarantees.map((g) => (
                    <li key={g} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176B3A]" aria-hidden="true" />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 border-t border-[#E5EBE5] pt-3 text-[11px] leading-4 text-[#80691C]">
                  <strong>Compromis :</strong> {rec.tradeOff}
                </p>
              </div>

              <button
                type="button"
                disabled={submittingPack !== null}
                onClick={() => requestQuote(rec.packName, rec.annualPremiumDzd)}
                className="mt-5 w-full bg-[#176B3A] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
              >
                {submittingPack === rec.packName
                  ? 'Enregistrement...'
                  : 'Demander ce devis officiel'}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Mes Devis History */}
      <section>
        <div className="border-b border-[#DCE4DC] pb-3">
          <h2 className="text-xl font-bold text-[#174B2D]">
            Mes devis ({quotes.length})
          </h2>
          <p className="mt-1 text-sm text-[#718075]">
            Suivez l’état de vos demandes de devis et les retours des conseillers GAM.
          </p>
        </div>

        {quotes.length === 0 ? (
          <div className="mt-5 border border-[#DCE4DC] bg-white p-10 text-center">
            <p className="font-semibold text-[#174B2D]">
              Aucun devis demandé pour le moment
            </p>
            <p className="mt-1 text-sm text-[#718075]">
              Sélectionnez une formule ci-dessus pour soumettre votre première demande.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {quotes.map((quote) => {
              const meta = STATUS_META[quote.status] || STATUS_META.requested
              return (
                <article
                  key={quote.id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-[#89958C]">
                        Référence devis
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#174B2D]">
                        {quote.quote_number}
                      </h3>
                    </div>
                    <span className={`border px-2.5 py-1 text-xs font-semibold ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E5EBE5] pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#718075]">Branche</span>
                      <span className="font-medium">{quote.contract_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718075]">Formule choisie</span>
                      <span className="font-semibold text-[#174B2D]">
                        {quote.selected_pack}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718075]">Budget indiqué</span>
                      <span className="font-medium">
                        {Number(quote.budget_dzd).toLocaleString('fr-FR')} DA
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718075]">Estimation indicative</span>
                      <span className="font-semibold text-[#176B3A]">
                        {Number(quote.estimated_premium_dzd).toLocaleString('fr-FR')} DA
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718075]">Date de demande</span>
                      <span className="font-medium">
                        {new Date(quote.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>

                  {quote.staff_note && (
                    <div className="mt-4 border-l-4 border-[#176B3A] bg-[#EFF7ED] p-3 text-xs text-[#174B2D]">
                      <strong>Retour GAM :</strong> {quote.staff_note}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
