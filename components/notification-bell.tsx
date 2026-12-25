'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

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
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)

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

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) loadNotifications()
        }}
        aria-label="Notifications"
        className="relative flex items-center gap-1.5 border border-[#D5DED6] bg-white px-3 py-2 text-xs font-semibold text-[#174B2D] transition hover:bg-[#F4F6F2]"
      >
        <span aria-hidden="true">🔔</span>
        <span className="hidden sm:inline">Notifications</span>
        {unreadCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center bg-[#176B3A] px-1 text-[11px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 border border-[#DCE4DC] bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-[#E5EBE5] px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#174B2D]">
              Notifications ({unreadCount} non lue{unreadCount > 1 ? 's' : ''})
            </p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-[#176B3A] hover:underline"
              >
                Tout marquer lu
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#E5EBE5]">
            {loading && items.length === 0 ? (
              <p className="p-4 text-xs text-[#718075]">Chargement...</p>
            ) : items.length === 0 ? (
              <p className="p-5 text-center text-xs text-[#718075]">
                Aucune notification pour le moment.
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
                        className="shrink-0 text-[11px] font-semibold text-[#176B3A] hover:underline"
                      >
                        Lu
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#526258]">
                    {item.body}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#89958C]">
                    <span>
                      {new Date(item.created_at).toLocaleDateString('fr-FR')}
                    </span>
                    {item.link && (
                      <Link
                        href={item.link}
                        onClick={() => {
                          if (!item.is_read) markOneRead(item.id)
                          setOpen(false)
                        }}
                        className="font-semibold text-[#176B3A] hover:underline"
                      >
                        Ouvrir →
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
