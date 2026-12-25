'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/lib/i18n'
import { translateContractType } from '@/lib/gam-data'
import type { Locale } from '@/lib/translations'

type Policy = {
  id: string
  policy_number: string
  contract_type: string | null
}

const COPY: Record<
  Locale,
  {
    requiredErr: string
    submitErr: string
    categoryLabel: string
    selectCategory: string
    catContract: string
    catClaim: string
    catPayment: string
    catService: string
    catOther: string
    policyLabel: string
    noSpecificPolicy: string
    subjectLabel: string
    subjectPlaceholder: string
    subjectHint: string
    descLabel: string
    descPlaceholder: string
    descHint: string
    notice: string
    sending: string
    submitBtn: string
  }
> = {
  fr: {
    requiredErr: 'Veuillez remplir correctement tous les champs obligatoires.',
    submitErr: 'Impossible de soumettre votre réclamation.',
    categoryLabel: 'Catégorie de réclamation *',
    selectCategory: 'Sélectionnez une catégorie',
    catContract: 'Contrat d’assurance',
    catClaim: 'Gestion d’un sinistre',
    catPayment: 'Paiement et facturation',
    catService: 'Service client',
    catOther: 'Autre demande',
    policyLabel: 'Contrat concerné',
    noSpecificPolicy: 'Aucun contrat spécifique',
    subjectLabel: 'Objet *',
    subjectPlaceholder: 'Résumez votre réclamation',
    subjectHint: '3 à 150 caractères.',
    descLabel: 'Description détaillée *',
    descPlaceholder:
      'Expliquez votre situation et précisez les informations utiles...',
    descHint: '10 à 5 000 caractères.',
    notice:
      'Votre réclamation sera enregistrée dans votre espace client. Sa soumission ne signifie pas qu’elle a déjà été traitée.',
    sending: 'Envoi en cours...',
    submitBtn: 'Soumettre ma réclamation',
  },
  en: {
    requiredErr: 'Please complete all required fields accurately.',
    submitErr: 'Unable to submit your complaint.',
    categoryLabel: 'Complaint category *',
    selectCategory: 'Select a category',
    catContract: 'Insurance policy',
    catClaim: 'Claim handling',
    catPayment: 'Payment & billing',
    catService: 'Customer service',
    catOther: 'Other request',
    policyLabel: 'Related policy',
    noSpecificPolicy: 'No specific policy',
    subjectLabel: 'Subject *',
    subjectPlaceholder: 'Summarize your complaint',
    subjectHint: '3 to 150 characters.',
    descLabel: 'Detailed description *',
    descPlaceholder: 'Explain your situation and provide helpful details...',
    descHint: '10 to 5,000 characters.',
    notice:
      'Your complaint will be saved in your customer portal. Submitting it does not mean it has already been resolved.',
    sending: 'Submitting...',
    submitBtn: 'Submit my complaint',
  },
  ar: {
    requiredErr: 'يرجى ملء جميع الحقول الإلزامية بشكل صحيح.',
    submitErr: 'تعذر تقديم الشكوى الخاصة بك.',
    categoryLabel: 'فئة الشكوى *',
    selectCategory: 'اختر فئة',
    catContract: 'عقد التأمين',
    catClaim: 'تسيير حادث',
    catPayment: 'الدفع والفوترة',
    catService: 'خدمة الزبائن',
    catOther: 'طلب آخر',
    policyLabel: 'العقد المعني',
    noSpecificPolicy: 'بدون عقد محدد',
    subjectLabel: 'الموضوع *',
    subjectPlaceholder: 'لخّص شكواك بإيجاز',
    subjectHint: 'من 3 إلى 150 حرفاً.',
    descLabel: 'الوصف المفصّل *',
    descPlaceholder: 'اشرح وضعيتك وقدّم كافة المعلومات المفيدة...',
    descHint: 'من 10 إلى 5000 حرف.',
    notice:
      'سيتم تسجيل شكواك في فضاء الزبون الخاص بك. تقديم الشكوى لا يعني أنها قد عُولجت بعد.',
    sending: 'جاري الإرسال...',
    submitBtn: 'إرسال الشكوى',
  },
}

export default function ComplaintForm({ policies }: { policies: Policy[] }) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]

  const [category, setCategory] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [policyId, setPolicyId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (
      !category ||
      subject.trim().length < 3 ||
      description.trim().length < 10
    ) {
      setError(c.requiredErr)
      return
    }

    setLoading(true)

    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()

    const { data, error: submitError } = await supabase.rpc(
      'submit_complaint',
      {
        p_category: category,
        p_subject: subject.trim(),
        p_description: description.trim(),
        p_policy_id: policyId || null,
      }
    )

    if (submitError || !data) {
      setError(submitError?.message || c.submitErr)
      setLoading(false)
      return
    }

    let notificationStatus = 'failed'

    try {
      const response = await fetch('/api/complaints/notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          complaintId: data,
        }),
      })

      if (response.ok) {
        notificationStatus = 'sent'
      }
    } catch (notificationError) {
      console.error('Complaint notification error:', notificationError)
    }

    router.push(
      `/dashboard/complaints/${data}?notification=${notificationStatus}`
    )
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          {c.categoryLabel}
        </label>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        >
          <option value="">{c.selectCategory}</option>
          <option value="contract">{c.catContract}</option>
          <option value="claim">{c.catClaim}</option>
          <option value="payment">{c.catPayment}</option>
          <option value="customer_service">{c.catService}</option>
          <option value="other">{c.catOther}</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          {c.policyLabel}
        </label>

        <select
          value={policyId}
          onChange={(e) => setPolicyId(e.target.value)}
          className="w-full border border-[#D5DED6] bg-white px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        >
          <option value="">{c.noSpecificPolicy}</option>

          {policies.map((policy) => (
            <option key={policy.id} value={policy.id}>
              {policy.policy_number}
              {policy.contract_type
                ? ` — ${translateContractType(policy.contract_type, locale)}`
                : ''}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          {c.subjectLabel}
        </label>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          minLength={3}
          maxLength={150}
          required
          placeholder={c.subjectPlaceholder}
          className="w-full border border-[#D5DED6] px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        />
        <p className="mt-1 text-xs text-[#89958C]">{c.subjectHint}</p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#174B2D]">
          {c.descLabel}
        </label>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={10}
          maxLength={5000}
          required
          rows={7}
          placeholder={c.descPlaceholder}
          className="w-full resize-y border border-[#D5DED6] px-4 py-3 text-sm outline-none focus:border-[#176B3A]"
        />
        <p className="mt-1 text-xs text-[#89958C]">{c.descHint}</p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="border-t border-[#E5EBE5] pt-5">
        <p className="mb-5 text-xs leading-5 text-[#718075]">{c.notice}</p>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] w-full items-center justify-center bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? c.sending : c.submitBtn}
        </button>
      </div>
    </form>
  )
}
