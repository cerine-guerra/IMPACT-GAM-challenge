'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Settings,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

type NotificationItem = {
  id: string
  type: string
  title: string
  body: string
  link: string | null
  is_read: boolean
  created_at: string
}

type NotificationPrefs = {
  email_renewals: boolean
  email_claims: boolean
  email_complaints: boolean
  email_quotes: boolean
  email_vehicle_inspection: boolean
}

const PREF_COPY: Record<
  Locale,
  {
    prefsBtn: string
    backList: string
    prefsTitle: string
    renewals: string
    claims: string
    complaints: string
    quotes: string
    inspection: string
    save: string
    saving: string
    saved: string
    enableBanner: string
    enableBtn: string
  }
> = {
  fr: {
    prefsBtn: 'Préférences',
    backList: 'Alertes',
    prefsTitle: 'Préférences d’alertes e-mail',
    renewals: 'Rappels de renouvellement (10 jours avant échéance)',
    claims: 'Suivi sinistres et validation des pièces',
    complaints: 'Réponses sur mes réclamations',
    quotes: 'Devis prêts et mises à jour',
    inspection: 'Rappel contrôle technique (15 jours avant)',
    save: 'Enregistrer',
    saving: 'Enregistrement...',
    saved: 'Préférences enregistrées.',
    enableBanner: 'Activez les alertes navigateur en temps réel.',
    enableBtn: 'Activer',
  },
  en: {
    prefsBtn: 'Preferences',
    backList: 'Alerts',
    prefsTitle: 'Email alert preferences',
    renewals: 'Renewal reminders (10 days before expiry)',
    claims: 'Claims updates & document verification',
    complaints: 'Support replies on complaints',
    quotes: 'Ready quotes & updates',
    inspection: 'Technical inspection reminder (15 days before)',
    save: 'Save preferences',
    saving: 'Saving...',
    saved: 'Preferences saved.',
    enableBanner: 'Enable browser alerts for instant updates.',
    enableBtn: 'Enable',
  },
  ar: {
    prefsBtn: 'التفضيلات',
    backList: 'التنبيهات',
    prefsTitle: 'تفضيلات تنبيهات البريد الإلكتروني',
    renewals: 'تذكير تجديد العقود (قبل 10 أيام)',
    claims: 'تحديثات الحوادث والتحقق من الوثائق',
    complaints: 'ردود خدمة الزبائن على الشكاوى',
    quotes: 'جاهزية عروض الأسعار وتحديثاتها',
    inspection: 'تذكير المراقبة التقنية (قبل 15 يوماً)',
    save: 'حفظ التفضيلات',
    saving: 'جاري الحفظ...',
    saved: 'تم حفظ التفضيلات بنجاح.',
    enableBanner: 'فعّل إشعارات المتصفح لتنبيهات فورية.',
    enableBtn: 'تفعيل',
  },
}

export default function NotificationBell() {
  const { t, locale } = useLanguage()
  const p = PREF_COPY[locale]
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'list' | 'prefs'>('list')
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [canPromptNotif, setCanPromptNotif] = useState(false)
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    email_renewals: true,
    email_claims: true,
    email_complaints: true,
    email_quotes: true,
    email_vehicle_inspection: true,
  })
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [prefsSaved, setPrefsSaved] = useState(false)

  async function loadNotifications() {
    setLoading(true)
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      setCanPromptNotif(true)
    } else {
      setCanPromptNotif(false)
    }
    const supabase = createClient()
    const [notifRes, prefsRes] = await Promise.all([
      supabase.rpc('get_my_notifications'),
      supabase.rpc('get_my_notification_preferences'),
    ])
    if (!notifRes.error && Array.isArray(notifRes.data)) {
      setItems(notifRes.data as NotificationItem[])
    }
    if (!prefsRes.error && prefsRes.data) {
      setPrefs(prefsRes.data as NotificationPrefs)
    }
    setLoading(false)
  }

  useEffect(() => {
    let cancelled = false
    async function init() {
      const supabase = createClient()
      const [notifRes, prefsRes] = await Promise.all([
        supabase.rpc('get_my_notifications'),
        supabase.rpc('get_my_notification_preferences'),
      ])
      if (cancelled) return
      if (!notifRes.error && Array.isArray(notifRes.data)) {
        setItems(notifRes.data as NotificationItem[])
      }
      if (!prefsRes.error && prefsRes.data) {
        setPrefs(prefsRes.data as NotificationPrefs)
      }
    }
    init()
    return () => {
      cancelled = true
    }
  }, [])

  const unreadCount = items.filter((item) => !item.is_read).length

  async function markOneRead(id: string) {
    const supabase = createClient()
    await supabase.rpc('mark_notification_read', { p_notification_id: id })
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
    )
  }

  async function markAllRead() {
    const supabase = createClient()
    await supabase.rpc('mark_all_notifications_read')
    setItems((prev) => prev.map((item) => ({ ...item, is_read: true })))
  }

  async function savePreferences() {
    setSavingPrefs(true)
    setPrefsSaved(false)
    const supabase = createClient()
    const { error } = await supabase.rpc('upsert_my_notification_preferences', {
      p_email_renewals: prefs.email_renewals,
      p_email_claims: prefs.email_claims,
      p_email_complaints: prefs.email_complaints,
      p_email_quotes: prefs.email_quotes,
      p_email_vehicle_inspection: prefs.email_vehicle_inspection,
    })
    setSavingPrefs(false)
    if (!error) setPrefsSaved(true)
  }

  const dateLocale =
    locale === 'ar' ? 'ar-DZ' : locale === 'en' ? 'en-GB' : 'fr-FR'

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) {
            setView('list')
            setPrefsSaved(false)
            loadNotifications()
          }
        }}
        aria-label={t('nav.notifications')}
        className="relative inline-flex min-h-[36px] items-center gap-1.5 border border-[#D5DED6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#174B2D] transition hover:bg-[#F4F6F2] sm:px-3"
      >
        <Bell className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
        <span className="hidden md:inline">{t('nav.notifications')}</span>
        {unreadCount > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center bg-[#176B3A] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-[72px] z-50 border border-[#DCE4DC] bg-white shadow-2xl sm:absolute sm:inset-auto sm:end-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-[#E5EBE5] px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              {view === 'list'
                ? `${t('nav.notifications')} (${unreadCount})`
                : p.prefsTitle}
            </p>
            <div className="flex items-center gap-2.5">
              {view === 'list' && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[#176B3A] hover:underline"
                >
                  {t('nav.markAllRead')}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPrefsSaved(false)
                  setView((v) => (v === 'list' ? 'prefs' : 'list'))
                }}
                title={view === 'list' ? p.prefsBtn : p.backList}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#59685E] hover:text-[#176B3A]"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">
                  {view === 'list' ? p.prefsBtn : p.backList}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('dash.close')}
                className="text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {view === 'prefs' ? (
            <div className="space-y-3 p-4">
              {(
                [
                  ['email_renewals', p.renewals],
                  ['email_claims', p.claims],
                  ['email_complaints', p.complaints],
                  ['email_quotes', p.quotes],
                  ['email_vehicle_inspection', p.inspection],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-start gap-2.5 text-xs text-[#26392D]"
                >
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={(e) => {
                      setPrefsSaved(false)
                      setPrefs((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#176B3A]"
                  />
                  <span>{label}</span>
                </label>
              ))}

              {prefsSaved && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#176B3A]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{p.saved}</span>
                </p>
              )}

              <button
                type="button"
                disabled={savingPrefs}
                onClick={savePreferences}
                className="mt-2 min-h-[38px] w-full bg-[#176B3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
              >
                {savingPrefs ? p.saving : p.save}
              </button>
            </div>
          ) : (
            <div className="max-h-[70vh] divide-y divide-[#E5EBE5] overflow-y-auto sm:max-h-96">
              {canPromptNotif && (
                <div className="flex items-center justify-between gap-2 bg-[#FBF7E7] px-4 py-2.5">
                  <p className="text-[11px] font-medium text-[#65551D]">
                    {p.enableBanner}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      window.dispatchEvent(
                        new CustomEvent('impact-gam:open-notif-prompt')
                      )
                    }}
                    className="shrink-0 bg-[#176B3A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#174B2D]"
                  >
                    {p.enableBtn}
                  </button>
                </div>
              )}
              {loading && items.length === 0 ? (
                <p className="p-4 text-xs text-[#718075]">...</p>
              ) : items.length === 0 ? (
                <p className="p-5 text-center text-xs text-[#718075]">
                  {t('nav.noNotifications')}
                </p>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 ${item.is_read ? 'bg-white' : 'bg-[#F3F8F2]'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-[#174B2D]">
                        {item.title}
                      </p>
                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={() => markOneRead(item.id)}
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#176B3A] hover:underline"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#526258]">
                      {item.body}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#89958C]">
                      <span>
                        {new Date(item.created_at).toLocaleDateString(
                          dateLocale
                        )}
                      </span>
                      {item.link && (
                        <Link
                          href={item.link}
                          onClick={() => {
                            if (!item.is_read) markOneRead(item.id)
                            setOpen(false)
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#176B3A] hover:underline"
                        >
                          <span>{t('nav.open')}</span>
                          <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
