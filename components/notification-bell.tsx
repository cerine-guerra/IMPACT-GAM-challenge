'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, Check, ArrowRight, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'

type NotificationItem = {
  id: string
  type: string
  title: string
  body: string
  link: string | null
  is_read: boolean
  created_at: string
}

export default function NotificationBell() {
  const { t, locale } = useLanguage()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [canPromptNotif, setCanPromptNotif] = useState(false)

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      setCanPromptNotif(true)
    }
  }, [open])

  async function loadNotifications() {
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase.rpc('get_my_notifications')
    if (!error && Array.isArray(data)) {
      setItems(data as NotificationItem[])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadNotifications()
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

  const dateLocale =
    locale === 'ar' ? 'ar-DZ' : locale === 'en' ? 'en-GB' : 'fr-FR'

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) loadNotifications()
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
              {t('nav.notifications')} ({unreadCount})
            </p>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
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
                onClick={() => setOpen(false)}
                aria-label={t('dash.close')}
                className="text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[70vh] divide-y divide-[#E5EBE5] overflow-y-auto sm:max-h-96">
            {canPromptNotif && (
              <div className="flex items-center justify-between gap-2 bg-[#FBF7E7] px-4 py-2.5">
                <p className="text-[11px] font-medium text-[#65551D]">
                  {locale === 'ar'
                    ? 'فعّل إشعارات المتصفح لتنبيهات فورية.'
                    : locale === 'en'
                      ? 'Enable browser alerts for instant updates.'
                      : 'Activez les alertes navigateur en temps réel.'}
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
                  {locale === 'ar'
                    ? 'تفعيل'
                    : locale === 'en'
                      ? 'Enable'
                      : 'Activer'}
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
                      {new Date(item.created_at).toLocaleDateString(dateLocale)}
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
        </div>
      )}
    </div>
  )
}
