import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getServerLocale } from '@/lib/i18n-server'
import { getDateLocale, type Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

export const instant = false

type AuditItem = {
  id: string
  actor_name: string
  action_type: string
  target_type: string
  target_id: string
  summary: string
  created_at: string
}

const UI: Record<
  Locale,
  {
    staffTag: string
    title: string
    backStaff: string
    empty: string
    colDate: string
    colActor: string
    colAction: string
    colTarget: string
    colSummary: string
  }
> = {
  fr: {
    staffTag: 'GAM Assurance · Traçabilité',
    title: 'Journal d’audit du personnel',
    backStaff: 'Tableau de bord staff',
    empty: 'Aucune action enregistrée dans le journal d’audit.',
    colDate: 'Date & Heure',
    colActor: 'Conseiller',
    colAction: 'Action',
    colTarget: 'Cible',
    colSummary: 'Détail',
  },
  en: {
    staffTag: 'GAM Assurance · Compliance',
    title: 'Staff Audit Log',
    backStaff: 'Staff dashboard',
    empty: 'No staff actions recorded yet.',
    colDate: 'Timestamp',
    colActor: 'Actor',
    colAction: 'Action',
    colTarget: 'Target',
    colSummary: 'Summary',
  },
  ar: {
    staffTag: 'GAM للتأمين · الرقابة',
    title: 'سجل تدقيق الموظفين',
    backStaff: 'لوحة تحكم الموظفين',
    empty: 'لا توجد إجراءات مسجلة في سجل التدقيق حتى الآن.',
    colDate: 'التاريخ والوقت',
    colActor: 'الموظف',
    colAction: 'الإجراء',
    colTarget: 'الهدف',
    colSummary: 'التفاصيل',
  },
}

export default async function StaffAuditPage() {
  await io()

  const supabase = await createClient()
  const locale = await getServerLocale()
  const ui = UI[locale]
  const dateLocale = getDateLocale(locale)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect('/login')
  const { data: isStaff } = await supabase.rpc('is_staff')
  if (!isStaff) redirect('/dashboard')

  const { data } = await supabase.rpc('get_staff_audit_logs', { p_limit: 100 })
  const logs = (data || []) as AuditItem[]

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase text-[#6D963F]">
              {ui.staffTag}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#174B2D] sm:text-2xl">
              {ui.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:underline"
            >
              <ArrowLeft
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
              <span>{ui.backStaff}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {logs.length === 0 ? (
          <div className="border border-[#DCE4DC] bg-white p-10 text-center text-sm text-[#718075]">
            {ui.empty}
          </div>
        ) : (
          <div className="overflow-hidden border border-[#DCE4DC] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-[#FAFBF9] text-xs uppercase text-[#59685E]">
                  <tr>
                    <th className="px-4 py-3.5 text-start">{ui.colDate}</th>
                    <th className="px-4 py-3.5 text-start">{ui.colActor}</th>
                    <th className="px-4 py-3.5 text-start">{ui.colAction}</th>
                    <th className="px-4 py-3.5 text-start">{ui.colTarget}</th>
                    <th className="px-4 py-3.5 text-start">{ui.colSummary}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EBE5]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFBF9]">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#718075]">
                        {new Date(log.created_at).toLocaleString(dateLocale)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#174B2D]">
                        {log.actor_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        <span className="border border-[#DCE4DC] bg-[#F4F6F2] px-2 py-0.5 font-medium text-[#174B2D]">
                          {log.action_type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-[#176B3A]">
                        {log.target_id}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#26392D]">
                        {log.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
