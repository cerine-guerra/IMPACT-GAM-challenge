import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getServerLocale } from '@/lib/i18n-server'
import type { Locale } from '@/lib/translations'
import PortalHeader from '@/components/portal-header'
import ComplaintForm from './complaint-form'

export const instant = false

type Policy = {
  id: string
  policy_number: string
  contract_type: string | null
}

const UI: Record<
  Locale,
  {
    back: string
    tag: string
    title: string
    sub: string
    footer: string
  }
> = {
  fr: {
    back: 'Retour aux réclamations',
    tag: 'Assistance et relation client',
    title: 'Déposer une réclamation',
    sub: 'Décrivez votre demande avec précision afin de permettre à nos services de l’examiner.',
    footer: 'Impact GAM · Espace client sécurisé',
  },
  en: {
    back: 'Back to complaints',
    tag: 'Customer support & relations',
    title: 'Submit a complaint',
    sub: 'Describe your request clearly so our customer care team can investigate and respond promptly.',
    footer: 'Impact GAM · Secure customer portal',
  },
  ar: {
    back: 'العودة إلى الشكاوى',
    tag: 'الدعم وعلاقة الزبائن',
    title: 'تقديم شكوى جديدة',
    sub: 'صف طلبك بدقة لتمكين مصالحنا من دراسته والرد عليك في أقرب وقت.',
    footer: 'Impact GAM · فضاء الزبائن المؤمّن',
  },
}

export default async function NewComplaintPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('requested_account_type, client_verified_at')
    .eq('id', user.id)
    .maybeSingle()

  if (
    profileError ||
    !profile ||
    profile.requested_account_type !== 'client' ||
    !profile.client_verified_at
  ) {
    redirect('/dashboard')
  }

  const { data: acknowledgement } = await supabase
    .from('terms_acceptances')
    .select('id')
    .eq('user_id', user.id)
    .eq('document_type', 'legal_reference_acknowledgement')
    .eq('consent_given', true)
    .limit(1)

  if (!acknowledgement || acknowledgement.length === 0) {
    redirect('/register?status=incomplete')
  }

  const { data, error } = await supabase.rpc('get_my_linked_policies')

  if (error) {
    console.error('Policy retrieval error:', error.message)
  }

  const policies = (data || []) as Policy[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <PortalHeader accountType="client" activePath="complaints" />

      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Link
          href="/dashboard/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{ui.back}</span>
        </Link>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
          {ui.tag}
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#174B2D] sm:text-3xl">
          {ui.title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#718075]">{ui.sub}</p>

        <section className="mt-8 border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
          <ComplaintForm policies={policies} />
        </section>

        <p className="mt-8 text-center text-xs text-[#89958C]">{ui.footer}</p>
      </div>
    </main>
  )
}
