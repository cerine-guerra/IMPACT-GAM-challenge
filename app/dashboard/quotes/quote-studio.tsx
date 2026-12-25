'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Ban, Check, CheckCircle2, Printer, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { recommendPacksForBudget, translateContractType } from '@/lib/gam-data'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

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

export type RenewalRequestRecord = {
  id: string
  request_number: string
  policy_id: string
  policy_number: string
  contract_type: string | null
  agency_name: string | null
  expiry_date: string | null
  request_type: string
  status: string
  customer_note: string | null
  staff_note: string | null
  created_at: string
}

const RENEWAL_STATUS_META: Record<
  Locale,
  Record<string, { label: string; cls: string }>
> = {
  fr: {
    requested: {
      label: 'Demandé — en étude',
      cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    },
    in_progress: {
      label: 'En cours de traitement',
      cls: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    approved: {
      label: 'Approuvé',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    completed: {
      label: 'Renouvelé',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    cancelled: {
      label: 'Annulé',
      cls: 'border-gray-200 bg-gray-100 text-gray-600',
    },
  },
  en: {
    requested: {
      label: 'Requested — under review',
      cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    },
    in_progress: {
      label: 'In progress',
      cls: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    approved: {
      label: 'Approved',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    completed: {
      label: 'Renewed',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    cancelled: {
      label: 'Cancelled',
      cls: 'border-gray-200 bg-gray-100 text-gray-600',
    },
  },
  ar: {
    requested: {
      label: 'مطلوب — قيد الدراسة',
      cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    },
    in_progress: {
      label: 'قيد المعالجة',
      cls: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    approved: {
      label: 'مقبول',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    completed: {
      label: 'تم التجديد',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    cancelled: {
      label: 'ملغى',
      cls: 'border-gray-200 bg-gray-100 text-gray-600',
    },
  },
}

const CONTRACT_TYPES = [
  'Automobile',
  'Habitation',
  'Voyage',
  'Responsabilité civile',
  'Multirisque professionnelle',
]

const STATUS_META: Record<
  Locale,
  Record<string, { label: string; cls: string }>
> = {
  fr: {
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
  },
  en: {
    requested: {
      label: 'Requested — under review',
      cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    },
    ready: {
      label: 'Quote ready',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    converted: {
      label: 'Converted / Subscribed',
      cls: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    cancelled: {
      label: 'Cancelled',
      cls: 'border-gray-200 bg-gray-100 text-gray-600',
    },
  },
  ar: {
    requested: {
      label: 'مطلوب — قيد الدراسة',
      cls: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    },
    ready: {
      label: 'عرض السعر جاهز',
      cls: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    },
    converted: {
      label: 'تم الاكتتاب',
      cls: 'border-blue-200 bg-blue-50 text-blue-700',
    },
    cancelled: {
      label: 'ملغى',
      cls: 'border-gray-200 bg-gray-100 text-gray-600',
    },
  },
}

const COPY: Record<
  Locale,
  {
    invalidBudget: string
    saveErr: string
    savedSuccess: (type: string, pack: string) => string
    simTag: string
    simTitle: string
    simSub: string
    disclaimer: string
    typeLabel: string
    budgetLabel: string
    assetLabel: string
    assetPlaceholder: string
    notesLabel: string
    notesPlaceholder: string
    recommendedBadge: (rank: number) => string
    withinBudget: string
    currencyShort: string
    perYearEst: string
    tradeOffLabel: string
    saving: string
    requestBtn: string
    myQuotesTitle: (n: number) => string
    myQuotesSub: string
    emptyTitle: string
    emptySub: string
    quoteRef: string
    branch: string
    chosenPack: string
    indicatedBudget: string
    indicativeEst: string
    requestDate: string
    gamReply: string
    cancelBtn: string
    deleteBtn: string
    confirmCancelPrompt: string
    confirmDeletePrompt: string
    confirmYesCancel: string
    confirmYesDelete: string
    keepBtn: string
    working: string
    cancelOk: (ref: string) => string
    deleteOk: (ref: string) => string
    actionErr: string
  }
> = {
  fr: {
    invalidBudget: 'Veuillez saisir un budget valide en DZD.',
    saveErr: 'Impossible d’enregistrer votre devis.',
    savedSuccess: (type, pack) =>
      `Votre demande de devis (${type} — ${pack}) a été enregistrée. Vous serez notifié dès que le devis définitif sera prêt.`,
    simTag: 'Simulateur budgétaire transparent',
    simTitle: 'Trouvez le pack GAM adapté à votre budget',
    simSub:
      'Indiquez la branche souhaitée et le budget annuel dont vous disposez pour comparer les 3 formules les plus pertinentes.',
    disclaimer:
      'Les estimations affichées sont indicatives et seront confirmées par votre conseiller GAM Assurance lors de l’émission du devis définitif.',
    typeLabel: 'Type d’assurance *',
    budgetLabel: 'Budget annuel disponible (DZD) *',
    assetLabel: 'Bien / Véhicule / Destination (facultatif)',
    assetPlaceholder: 'Ex. Renault Clio 2022, F3 Alger...',
    notesLabel: 'Précisions complémentaires (facultatif)',
    notesPlaceholder: 'Ex. Paiement semestriel souhaité, besoin d’assistance...',
    recommendedBadge: (rank) => `#${rank} Recommandé`,
    withinBudget: 'Dans votre budget',
    currencyShort: 'DA',
    perYearEst: 'DZD / an (estimé)',
    tradeOffLabel: 'Compromis',
    saving: 'Enregistrement...',
    requestBtn: 'Demander ce devis officiel',
    myQuotesTitle: (n) => `Mes devis (${n})`,
    myQuotesSub:
      'Suivez l’état de vos demandes de devis et les retours des conseillers GAM.',
    emptyTitle: 'Aucun devis demandé pour le moment',
    emptySub:
      'Sélectionnez une formule ci-dessus pour soumettre votre première demande.',
    quoteRef: 'Référence devis',
    branch: 'Branche',
    chosenPack: 'Formule choisie',
    indicatedBudget: 'Budget indiqué',
    indicativeEst: 'Estimation indicative',
    requestDate: 'Date de demande',
    gamReply: 'Retour GAM',
    cancelBtn: 'Annuler la demande',
    deleteBtn: 'Supprimer',
    confirmCancelPrompt: 'Voulez-vous annuler cette demande de devis ?',
    confirmDeletePrompt:
      'Supprimer définitivement ce devis de votre historique ?',
    confirmYesCancel: 'Confirmer l’annulation',
    confirmYesDelete: 'Confirmer la suppression',
    keepBtn: 'Conserver',
    working: 'Traitement...',
    cancelOk: (ref) => `La demande de devis ${ref} a été annulée.`,
    deleteOk: (ref) => `Le devis ${ref} a été supprimé.`,
    actionErr: 'Impossible de modifier ce devis pour le moment.',
  },
  en: {
    invalidBudget: 'Please enter a valid budget in DZD.',
    saveErr: 'Unable to save your quote request.',
    savedSuccess: (type, pack) =>
      `Your quote request (${type} — ${pack}) has been saved. You will be notified as soon as your official quote is ready.`,
    simTag: 'Transparent budget simulator',
    simTitle: 'Find the GAM plan that fits your budget',
    simSub:
      'Choose your insurance line and available annual budget to compare the top 3 matching plans.',
    disclaimer:
      'Displayed estimates are indicative and will be confirmed by your GAM Assurance advisor when issuing your final quote.',
    typeLabel: 'Insurance type *',
    budgetLabel: 'Available annual budget (DZD) *',
    assetLabel: 'Property / Vehicle / Destination (optional)',
    assetPlaceholder: 'E.g. Renault Clio 2022, 3-room apartment Algiers...',
    notesLabel: 'Additional notes (optional)',
    notesPlaceholder:
      'E.g. Semi-annual payment preferred, roadside assistance...',
    recommendedBadge: (rank) => `#${rank} Recommended`,
    withinBudget: 'Within budget',
    currencyShort: 'DZD',
    perYearEst: 'DZD / year (estimated)',
    tradeOffLabel: 'Trade-off',
    saving: 'Saving...',
    requestBtn: 'Request this official quote',
    myQuotesTitle: (n) => `My quotes (${n})`,
    myQuotesSub:
      'Track the status of your quote requests and advisor responses from GAM.',
    emptyTitle: 'No quotes requested yet',
    emptySub: 'Select a plan above to submit your first quote request.',
    quoteRef: 'Quote reference',
    branch: 'Line of business',
    chosenPack: 'Selected plan',
    indicatedBudget: 'Stated budget',
    indicativeEst: 'Indicative estimate',
    requestDate: 'Request date',
    gamReply: 'GAM Advisor note',
    cancelBtn: 'Cancel request',
    deleteBtn: 'Delete',
    confirmCancelPrompt: 'Do you want to cancel this quote request?',
    confirmDeletePrompt:
      'Permanently delete this quote from your history?',
    confirmYesCancel: 'Confirm cancellation',
    confirmYesDelete: 'Confirm deletion',
    keepBtn: 'Keep',
    working: 'Processing...',
    cancelOk: (ref) => `Quote request ${ref} has been cancelled.`,
    deleteOk: (ref) => `Quote ${ref} has been deleted.`,
    actionErr: 'Unable to update this quote right now.',
  },
  ar: {
    invalidBudget: 'يرجى إدخال ميزانية صالحة بالدينار الجزائري.',
    saveErr: 'تعذر تسجيل طلب عرض السعر.',
    savedSuccess: (type, pack) =>
      `تم تسجيل طلب عرض السعر (${type} — ${pack}) بنجاح. سيتم إشعارك فور جاهزية العرض الرسمي.`,
    simTag: 'محاكي الميزانية الشفاف',
    simTitle: 'اعثر على باقة GAM المناسبة لميزانيتك',
    simSub:
      'حدّد فرع التأمين المطلوب والميزانية السنوية المتاحة لمقارنة أفضل 3 عروض مناسبة لك.',
    disclaimer:
      'التقديرات المعروضة استرشادية وسيؤكدها مستشار GAM للتأمين عند إصدار عرض السعر النهائي.',
    typeLabel: 'نوع التأمين *',
    budgetLabel: 'الميزانية السنوية المتاحة (دج) *',
    assetLabel: 'الممتلكات / المركبة / الوجهة (اختياري)',
    assetPlaceholder: 'مثال: رونو كليو 2022، شقة F3 بالجزائر...',
    notesLabel: 'ملاحظات إضافية (اختياري)',
    notesPlaceholder: 'مثال: الدفع نصف السنوي مفضل، الحاجة لخدمة المساعدة...',
    recommendedBadge: (rank) => `المقترح #${rank}`,
    withinBudget: 'ضمن ميزانيتك',
    currencyShort: 'دج',
    perYearEst: 'دج / سنوياً (تقديري)',
    tradeOffLabel: 'المفاضلة',
    saving: 'جاري التسجيل...',
    requestBtn: 'طلب هذا العرض الرسمي',
    myQuotesTitle: (n) => `عروض أسعاري (${n})`,
    myQuotesSub: 'تابع حالة طلبات عروض الأسعار وردود مستشاري GAM.',
    emptyTitle: 'لم يتم طلب أي عرض سعر بعد',
    emptySub: 'اختر باقة من الأعلى لتقديم طلبك الأول.',
    quoteRef: 'مرجع عرض السعر',
    branch: 'الفرع',
    chosenPack: 'الباقة المختارة',
    indicatedBudget: 'الميزانية المحددة',
    indicativeEst: 'التقدير الاسترشادي',
    requestDate: 'تاريخ الطلب',
    gamReply: 'رد مستشار GAM',
    cancelBtn: 'إلغاء الطلب',
    deleteBtn: 'حذف',
    confirmCancelPrompt: 'هل تريد إلغاء طلب عرض السعر هذا؟',
    confirmDeletePrompt: 'هل تريد حذف عرض السعر هذا نهائياً من سجلك؟',
    confirmYesCancel: 'تأكيد الإلغاء',
    confirmYesDelete: 'تأكيد الحذف',
    keepBtn: 'الإبقاء',
    working: 'جاري التنفيذ...',
    cancelOk: (ref) => `تم إلغاء طلب عرض السعر ${ref}.`,
    deleteOk: (ref) => `تم حذف عرض السعر ${ref}.`,
    actionErr: 'تعذر تحديث عرض السعر حالياً.',
  },
}

export default function QuoteStudio({
  initialQuotes,
  initialRenewals = [],
  isClient = false,
}: {
  initialQuotes: QuoteRecord[]
  initialRenewals?: RenewalRequestRecord[]
  isClient?: boolean
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const dateLocale = getDateLocale(locale)
  const statusMap = STATUS_META[locale]
  const renewalStatusMap = RENEWAL_STATUS_META[locale]

  const [quotes, setQuotes] = useState<QuoteRecord[]>(initialQuotes)
  const [renewals, setRenewals] =
    useState<RenewalRequestRecord[]>(initialRenewals)
  const [pendingRenewalAction, setPendingRenewalAction] = useState<{
    id: string
    type: 'cancel' | 'delete'
  } | null>(null)
  const [busyRenewalId, setBusyRenewalId] = useState<string | null>(null)
  const [renewalMsg, setRenewalMsg] = useState('')
  const [renewalErr, setRenewalErr] = useState('')
  const [contractType, setContractType] = useState('Automobile')
  const [budget, setBudget] = useState('45000')
  const [notes, setNotes] = useState('')
  const [vehicleOrAsset, setVehicleOrAsset] = useState('')
  const [submittingPack, setSubmittingPack] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [pendingAction, setPendingAction] = useState<{
    quoteId: string
    type: 'cancel' | 'delete'
  } | null>(null)
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null)
  const [historyMessage, setHistoryMessage] = useState('')
  const [historyError, setHistoryError] = useState('')

  const numericBudget = Math.max(1000, Number(budget) || 0)
  const recommendations = recommendPacksForBudget(
    contractType,
    numericBudget,
    locale
  )

  async function requestQuote(
    packName: string,
    estimatedPremiumDzd: number,
    e?: FormEvent
  ) {
    if (e) e.preventDefault()
    setError('')
    setSuccess('')

    if (numericBudget < 1000) {
      setError(c.invalidBudget)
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
      setError(rpcError?.message || c.saveErr)
      setSubmittingPack(null)
      return
    }

    const { data: refreshed } = await supabase.rpc('get_my_quotes')
    if (Array.isArray(refreshed)) {
      setQuotes(refreshed as QuoteRecord[])
    }

    setSuccess(
      c.savedSuccess(translateContractType(contractType, locale), packName)
    )
    setNotes('')
    setVehicleOrAsset('')
    setSubmittingPack(null)
    router.refresh()
  }

  async function handleConfirmQuoteAction(
    quote: QuoteRecord,
    action: 'cancel' | 'delete'
  ) {
    setHistoryError('')
    setHistoryMessage('')
    setBusyQuoteId(quote.id)

    const supabase = createClient()
    const rpcName =
      action === 'cancel' ? 'cancel_my_quote' : 'delete_my_quote'

    const { error: rpcError } = await supabase.rpc(rpcName, {
      p_quote_id: quote.id,
    })

    setBusyQuoteId(null)
    setPendingAction(null)

    if (rpcError) {
      setHistoryError(rpcError.message || c.actionErr)
      return
    }

    if (action === 'cancel') {
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === quote.id ? { ...q, status: 'cancelled' } : q
        )
      )
      setHistoryMessage(c.cancelOk(quote.quote_number))
    } else {
      setQuotes((prev) => prev.filter((q) => q.id !== quote.id))
      setHistoryMessage(c.deleteOk(quote.quote_number))
    }

    router.refresh()
  }

  async function handleConfirmRenewalAction(
    renewal: RenewalRequestRecord,
    action: 'cancel' | 'delete'
  ) {
    setRenewalErr('')
    setRenewalMsg('')
    setBusyRenewalId(renewal.id)

    const supabase = createClient()
    const rpcName =
      action === 'cancel'
        ? 'cancel_my_renewal_request'
        : 'delete_my_renewal_request'

    const { error: rpcError } = await supabase.rpc(rpcName, {
      p_request_id: renewal.id,
    })

    setBusyRenewalId(null)
    setPendingRenewalAction(null)

    if (rpcError) {
      setRenewalErr(rpcError.message || c.actionErr)
      return
    }

    if (action === 'cancel') {
      setRenewals((prev) =>
        prev.map((r) =>
          r.id === renewal.id ? { ...r, status: 'cancelled' } : r
        )
      )
      setRenewalMsg(c.cancelOk(renewal.request_number))
    } else {
      setRenewals((prev) => prev.filter((r) => r.id !== renewal.id))
      setRenewalMsg(c.deleteOk(renewal.request_number))
    }

    router.refresh()
  }

  return (
    <div className="space-y-10">
      <section className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
        <div className="border-b border-[#E5EBE5] pb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
            {c.simTag}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
            {c.simTitle}
          </h2>
          <p className="mt-2 text-sm text-[#718075]">{c.simSub}</p>
          <div className="mt-4 border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-2.5 text-xs text-[#65551D]">
            {c.disclaimer}
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-[#26392D]">
              {c.typeLabel}
            </label>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#176B3A]"
            >
              {CONTRACT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {translateContractType(type, locale)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#26392D]">
              {c.budgetLabel}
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
              {c.assetLabel}
            </label>
            <input
              type="text"
              value={vehicleOrAsset}
              onChange={(e) => setVehicleOrAsset(e.target.value)}
              placeholder={c.assetPlaceholder}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-semibold text-[#26392D]">
            {c.notesLabel}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={c.notesPlaceholder}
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
                    {c.recommendedBadge(rec.rank)}
                  </span>

                  <span
                    className={`border px-2 py-0.5 text-[11px] font-semibold ${
                      rec.fitsBudget
                        ? 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {rec.fitsBudget
                      ? c.withinBudget
                      : `+${rec.priceGapDzd.toLocaleString(dateLocale)} ${c.currencyShort}`}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#174B2D]">
                  {rec.packName}
                </h3>

                <p className="mt-2 text-2xl font-black text-[#176B3A]">
                  {rec.annualPremiumDzd.toLocaleString(dateLocale)}{' '}
                  <span className="text-xs font-semibold text-[#718075]">
                    {c.perYearEst}
                  </span>
                </p>

                <p className="mt-3 text-xs leading-5 text-[#26392D]">
                  {rec.reason}
                </p>

                <ul className="mt-4 space-y-1.5 border-t border-[#E5EBE5] pt-3 text-xs text-[#435449]">
                  {rec.guarantees.map((g) => (
                    <li key={g} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176B3A]"
                        aria-hidden="true"
                      />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 border-t border-[#E5EBE5] pt-3 text-[11px] leading-4 text-[#80691C]">
                  <strong>{c.tradeOffLabel}:</strong> {rec.tradeOff}
                </p>
              </div>

              <button
                type="button"
                disabled={submittingPack !== null}
                onClick={() => requestQuote(rec.packName, rec.annualPremiumDzd)}
                className="mt-5 min-h-[44px] w-full bg-[#176B3A] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
              >
                {submittingPack === rec.packName ? c.saving : c.requestBtn}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="border-b border-[#DCE4DC] pb-3">
          <h2 className="text-xl font-bold text-[#174B2D]">
            {c.myQuotesTitle(quotes.length)}
          </h2>
          <p className="mt-1 text-sm text-[#718075]">{c.myQuotesSub}</p>
        </div>

        {historyError && (
          <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {historyError}
          </div>
        )}

        {historyMessage && (
          <div className="mt-4 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#176B3A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{historyMessage}</span>
          </div>
        )}

        {quotes.length === 0 ? (
          <div className="mt-5 border border-[#DCE4DC] bg-white p-10 text-center">
            <p className="font-semibold text-[#174B2D]">{c.emptyTitle}</p>
            <p className="mt-1 text-sm text-[#718075]">{c.emptySub}</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {quotes.map((quote) => {
              const meta = statusMap[quote.status] || statusMap.requested
              const canCancel =
                quote.status === 'requested' || quote.status === 'ready'
              const canDelete = quote.status !== 'converted'
              const isConfirming = pendingAction?.quoteId === quote.id
              const isBusy = busyQuoteId === quote.id

              return (
                <article
                  key={quote.id}
                  className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-[#89958C]">
                        {c.quoteRef}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#174B2D]">
                        {quote.quote_number}
                      </h3>
                    </div>
                    <span
                      className={`border px-2.5 py-1 text-xs font-semibold ${meta.cls}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E5EBE5] pt-4 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#718075]">{c.branch}</span>
                      <span className="font-medium">
                        {translateContractType(quote.contract_type, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#718075]">{c.chosenPack}</span>
                      <span className="font-semibold text-[#174B2D]">
                        {quote.selected_pack}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#718075]">
                        {c.indicatedBudget}
                      </span>
                      <span className="font-medium">
                        {Number(quote.budget_dzd).toLocaleString(dateLocale)}{' '}
                        {c.currencyShort}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#718075]">{c.indicativeEst}</span>
                      <span className="font-semibold text-[#176B3A]">
                        {Number(quote.estimated_premium_dzd).toLocaleString(
                          dateLocale
                        )}{' '}
                        {c.currencyShort}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#718075]">{c.requestDate}</span>
                      <span className="font-medium">
                        {new Date(quote.created_at).toLocaleDateString(
                          dateLocale
                        )}
                      </span>
                    </div>
                  </div>

                  {quote.staff_note && (
                    <div className="mt-4 border-s-4 border-[#176B3A] bg-[#EFF7ED] p-3 text-xs text-[#174B2D]">
                      <strong>{c.gamReply}:</strong> {quote.staff_note}
                    </div>
                  )}

                  {(canCancel || canDelete) && (
                    <div className="mt-4 border-t border-[#E5EBE5] pt-4">
                      {isConfirming ? (
                        <div className="border border-amber-200 bg-amber-50 p-3">
                          <p className="text-xs font-semibold text-amber-900">
                            {pendingAction.type === 'cancel'
                              ? c.confirmCancelPrompt
                              : c.confirmDeletePrompt}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleConfirmQuoteAction(
                                  quote,
                                  pendingAction.type
                                )
                              }
                              className="min-h-[36px] bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                            >
                              {isBusy
                                ? c.working
                                : pendingAction.type === 'cancel'
                                  ? c.confirmYesCancel
                                  : c.confirmYesDelete}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setPendingAction(null)}
                              className="min-h-[36px] border border-[#D5DED6] bg-white px-3 py-1.5 text-xs font-semibold text-[#26392D] transition hover:bg-[#F4F6F2]"
                            >
                              {c.keepBtn}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {canCancel && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setPendingAction({
                                  quoteId: quote.id,
                                  type: 'cancel',
                                })
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                            >
                              <Ban
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{c.cancelBtn}</span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setPendingAction({
                                  quoteId: quote.id,
                                  type: 'delete',
                                })
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{c.deleteBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const w = window.open('', '_blank', 'width=760,height=680')
                              if (!w) return
                              const dirAttr = locale === 'ar' ? 'rtl' : 'ltr'
                              w.document.write(`<!DOCTYPE html><html lang="${locale}" dir="${dirAttr}"><head><title>${quote.quote_number} — GAM Assurance</title><style>body{font-family:Arial,sans-serif;color:#17251C;padding:36px;max-width:680px;margin:auto}h1{color:#174B2D;margin-bottom:4px}.bar{height:5px;background:#176B3A;margin:16px 0 24px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:10px 8px;border-bottom:1px solid #E5EBE5;font-size:14px}.k{color:#59685E}.v{font-weight:700;text-align:end}.note{margin-top:20px;padding:12px;background:#F4F6F2;border-inline-start:4px solid #176B3A;font-size:12px}</style></head><body><h1>GAM Assurance — ${quote.quote_number}</h1><p style="font-size:13px;color:#59685E">${c.quoteRef}: ${quote.quote_number}</p><div class="bar"></div><table><tr><td class="k">${c.branch}</td><td class="v">${translateContractType(quote.contract_type, locale)}</td></tr><tr><td class="k">${c.chosenPack}</td><td class="v">${quote.selected_pack}</td></tr><tr><td class="k">${c.indicatedBudget}</td><td class="v">${Number(quote.budget_dzd).toLocaleString(dateLocale)} ${c.currencyShort}</td></tr><tr><td class="k">${c.indicativeEst}</td><td class="v">${Number(quote.estimated_premium_dzd).toLocaleString(dateLocale)} ${c.currencyShort}</td></tr><tr><td class="k">${c.requestDate}</td><td class="v">${new Date(quote.created_at).toLocaleDateString(dateLocale)}</td></tr></table>${quote.staff_note ? `<div class="note"><strong>${c.gamReply}:</strong> ${quote.staff_note.replace(/</g, '&lt;')}</div>` : ''}<p style="margin-top:28px;font-size:11px;color:#718075">${c.disclaimer}</p><script>window.onload=()=>window.print()</script></body></html>`)
                              w.document.close()
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D5DED6] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#174B2D] transition hover:bg-[#EFF7ED]"
                          >
                            <Printer
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              {locale === 'ar'
                                ? 'طباعة / PDF'
                                : locale === 'en'
                                  ? 'Print / PDF'
                                  : 'Imprimer / PDF'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      {isClient && (
        <section id="renewals">
          <div className="border-b border-[#DCE4DC] pb-3">
            <h2 className="text-xl font-bold text-[#174B2D]">
              {locale === 'ar'
                ? `طلبات تجديد العقود (${renewals.length})`
                : locale === 'en'
                  ? `My renewal requests (${renewals.length})`
                  : `Mes demandes de renouvellement (${renewals.length})`}
            </h2>
            <p className="mt-1 text-sm text-[#718075]">
              {locale === 'ar'
                ? 'تابع حالة طلبات تجديد عقودك بنفس الشروط لدى وكالتك GAM.'
                : locale === 'en'
                  ? 'Track your same-terms policy renewal requests submitted to your GAM agency.'
                  : 'Suivez l’état de vos demandes de renouvellement à l’identique transmises à votre agence GAM.'}
            </p>
          </div>

          {renewalErr && (
            <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {renewalErr}
            </div>
          )}

          {renewalMsg && (
            <div className="mt-4 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#176B3A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{renewalMsg}</span>
            </div>
          )}

          {renewals.length === 0 ? (
            <div className="mt-5 border border-[#DCE4DC] bg-white p-8 text-center">
              <p className="font-semibold text-[#174B2D]">
                {locale === 'ar'
                  ? 'لا توجد طلبات تجديد حالياً'
                  : locale === 'en'
                    ? 'No renewal requests yet'
                    : 'Aucune demande de renouvellement en cours'}
              </p>
              <p className="mt-1 text-xs text-[#718075]">
                {locale === 'ar'
                  ? 'يمكنك طلب تجديد عقدك من لوحة التحكم عند اقتراب تاريخ الانتهاء.'
                  : locale === 'en'
                    ? 'You can request a same-terms renewal directly from any expiring policy card on your dashboard.'
                    : 'Vous pouvez demander le renouvellement identique directement depuis la carte de votre contrat sur le tableau de bord.'}
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {renewals.map((r) => {
                const rMeta =
                  renewalStatusMap[r.status] || renewalStatusMap.requested
                const canCancelR =
                  r.status === 'requested' || r.status === 'in_progress'
                const canDeleteR = r.status !== 'completed'
                const isConfirmingR = pendingRenewalAction?.id === r.id
                const isBusyR = busyRenewalId === r.id

                return (
                  <article
                    key={r.id}
                    className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase text-[#89958C]">
                          {locale === 'ar'
                            ? 'مرجع التجديد'
                            : locale === 'en'
                              ? 'Renewal reference'
                              : 'Référence renouvellement'}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-[#174B2D]">
                          {r.request_number}
                        </h3>
                      </div>
                      <span
                        className={`border px-2.5 py-1 text-xs font-semibold ${rMeta.cls}`}
                      >
                        {rMeta.label}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#E5EBE5] pt-4 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#718075]">
                          {locale === 'ar'
                            ? 'رقم العقد'
                            : locale === 'en'
                              ? 'Policy number'
                              : 'Numéro de police'}
                        </span>
                        <span className="font-semibold text-[#174B2D]">
                          {r.policy_number}
                        </span>
                      </div>
                      {r.contract_type && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#718075]">{c.branch}</span>
                          <span className="font-medium">
                            {translateContractType(r.contract_type, locale)}
                          </span>
                        </div>
                      )}
                      {r.agency_name && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#718075]">
                            {locale === 'ar'
                              ? 'الوكالة'
                              : locale === 'en'
                                ? 'Agency'
                                : 'Agence'}
                          </span>
                          <span className="font-medium">{r.agency_name}</span>
                        </div>
                      )}
                      {r.expiry_date && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#718075]">
                            {locale === 'ar'
                              ? 'تاريخ الانتهاء'
                              : locale === 'en'
                                ? 'Expiry date'
                                : 'Date d’échéance'}
                          </span>
                          <span className="font-medium">
                            {new Date(
                              `${r.expiry_date}T12:00:00`
                            ).toLocaleDateString(dateLocale)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-[#718075]">{c.requestDate}</span>
                        <span className="font-medium">
                          {new Date(r.created_at).toLocaleDateString(
                            dateLocale
                          )}
                        </span>
                      </div>
                    </div>

                    {r.customer_note && (
                      <p className="mt-3 border-t border-[#E5EBE5] pt-3 text-xs text-[#526258]">
                        {r.customer_note}
                      </p>
                    )}

                    {r.staff_note && (
                      <div className="mt-4 border-s-4 border-[#176B3A] bg-[#EFF7ED] p-3 text-xs text-[#174B2D]">
                        <strong>{c.gamReply}:</strong> {r.staff_note}
                      </div>
                    )}

                    {(canCancelR || canDeleteR) && (
                      <div className="mt-4 border-t border-[#E5EBE5] pt-4">
                        {isConfirmingR ? (
                          <div className="border border-amber-200 bg-amber-50 p-3">
                            <p className="text-xs font-semibold text-amber-900">
                              {pendingRenewalAction.type === 'cancel'
                                ? c.confirmCancelPrompt
                                : c.confirmDeletePrompt}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={isBusyR}
                                onClick={() =>
                                  handleConfirmRenewalAction(
                                    r,
                                    pendingRenewalAction.type
                                  )
                                }
                                className="min-h-[36px] bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                              >
                                {isBusyR
                                  ? c.working
                                  : pendingRenewalAction.type === 'cancel'
                                    ? c.confirmYesCancel
                                    : c.confirmYesDelete}
                              </button>
                              <button
                                type="button"
                                disabled={isBusyR}
                                onClick={() => setPendingRenewalAction(null)}
                                className="min-h-[36px] border border-[#D5DED6] bg-white px-3 py-1.5 text-xs font-semibold text-[#26392D] transition hover:bg-[#F4F6F2]"
                              >
                                {c.keepBtn}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {canCancelR && (
                              <button
                                type="button"
                                disabled={isBusyR}
                                onClick={() =>
                                  setPendingRenewalAction({
                                    id: r.id,
                                    type: 'cancel',
                                  })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                              >
                                <Ban
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{c.cancelBtn}</span>
                              </button>
                            )}
                            {canDeleteR && (
                              <button
                                type="button"
                                disabled={isBusyR}
                                onClick={() =>
                                  setPendingRenewalAction({
                                    id: r.id,
                                    type: 'delete',
                                  })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{c.deleteBtn}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
