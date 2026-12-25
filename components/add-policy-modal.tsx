'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Plus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'

export default function AddPolicyModal() {
  const router = useRouter()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [policyNumber, setPolicyNumber] = useState('')
  const [clientName, setClientName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    const supabase = createClient()
    const { data, error: rpcError } = await supabase.rpc(
      'verify_and_link_policy',
      {
        p_policy_number: policyNumber.trim(),
        p_client_name: clientName.trim(),
      }
    )

    setLoading(false)

    if (rpcError || data !== true) {
      setError(
        rpcError?.message ||
          'Impossible de vérifier ce contrat. Vérifiez le numéro de police et le nom du souscripteur.'
      )
      return
    }

    setSuccess('Contrat vérifié et ajouté à votre espace personnel.')
    setPolicyNumber('')
    setClientName('')
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError('')
          setSuccess('')
          setOpen(true)
        }}
        className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-[#176B3A] bg-white px-4 py-2 text-sm font-semibold text-[#176B3A] transition hover:bg-[#EFF7ED]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{t('dash.addPolicyBtn')}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251A]/60 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-policy-title"
            className="w-full max-w-md border border-[#DCE4DC] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5EBE5] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
                  Mes autres contrats GAM
                </p>
                <h2
                  id="add-policy-title"
                  className="mt-1 text-xl font-bold text-[#174B2D]"
                >
                  Associer un contrat
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('dash.close')}
                className="p-1.5 text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-5 text-[#718075]">
              Saisissez le numéro de police et le nom complet de l’assuré tels
              qu’ils apparaissent sur le contrat. Un contrat déjà lié à un autre
              compte ne peut pas être réassocié.
            </p>

            {error && (
              <div className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-4 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] p-3 text-xs text-[#176B3A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#26392D]">
                  Numéro de police *
                </label>
                <input
                  type="text"
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  placeholder="Ex. POL-2026-000018"
                  required
                  className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#26392D]">
                  Nom complet de l’assuré *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex. Aya Benyahia"
                  required
                  className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#59685E] hover:bg-[#F4F6F2]"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-60"
                >
                  {loading ? 'Vérification...' : 'Vérifier et ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
