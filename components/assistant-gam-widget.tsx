'use client'

import { useRef, useState, type FormEvent } from 'react'
import { Bot, Lock, RotateCcw, Send, X } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  sources?: string[]
  redactionsCount?: number
  detectedTypes?: string[]
  escalationSuggested?: boolean
}

const SUGGESTED_QUESTIONS: Record<Locale, string[]> = {
  fr: [
    'Quelles sont les étapes pour déclarer un sinistre ?',
    'Quelles pièces justificatives sont attendues ?',
    'Comment fonctionne le renouvellement à 10 jours ?',
    'Comment trouver l’agence la plus proche ou les numéros d’urgence ?',
  ],
  en: [
    'What are the steps to declare a claim?',
    'Which supporting documents are expected?',
    'How does the 10-day policy renewal work?',
    'How can I find the nearest agency or emergency numbers?',
  ],
  ar: [
    'ما هي خطوات التصريح بحادث؟',
    'ما هي الوثائق المطلوبة للتصريح المسبق؟',
    'كيف يعمل تجديد العقد قبل 10 أيام؟',
    'كيف أجد أقرب وكالة أو أرقام الطوارئ؟',
  ],
}

const NEW_CHAT_LABEL: Record<Locale, string> = {
  fr: 'Nouvelle discussion',
  en: 'New chat',
  ar: 'محادثة جديدة',
}

const COMMON_QUESTIONS_TITLE: Record<Locale, string> = {
  fr: 'Questions fréquentes',
  en: 'Common questions',
  ar: 'الأسئلة الشائعة',
}

export default function AssistantGamWidget() {
  const { t, locale } = useLanguage()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [chatSessionKey, setChatSessionKey] = useState(0)
  const msgSeqRef = useRef(0)
  // User-initiated conversation history (preserved across language switches)
  const [history, setHistory] = useState<ChatMessage[]>([])

  const welcomeMsg: ChatMessage = {
    id: `welcome-${chatSessionKey}`,
    role: 'assistant',
    text: t('ai.welcome'),
    sources: [t('ai.welcomeSource')],
  }

  const messages = [welcomeMsg, ...history]

  function startNewChat() {
    if (loading) return
    setHistory([])
    setInput('')
    setChatSessionKey((prev) => prev + 1)
  }

  async function askQuestion(questionText: string) {
    const trimmed = questionText.trim()
    if (!trimmed || loading) return

    msgSeqRef.current += 1
    const userMsg: ChatMessage = {
      id: `u-${msgSeqRef.current}`,
      role: 'user',
      text: trimmed,
    }

    setHistory((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, locale }),
      })

      const data = await response.json()

      if (!response.ok) {
        msgSeqRef.current += 1
        setHistory((prev) => [
          ...prev,
          {
            id: `e-${msgSeqRef.current}`,
            role: 'assistant',
            text: data.error || t('common.loading'),
          },
        ])
      } else {
        msgSeqRef.current += 1
        setHistory((prev) => [
          ...prev,
          {
            id: `a-${msgSeqRef.current}`,
            role: 'assistant',
            text: data.answer,
            sources: data.sources,
            redactionsCount: data.redactionsCount,
            detectedTypes: data.detectedTypes,
            escalationSuggested: data.escalationSuggested,
          },
        ])
      }
    } catch {
      msgSeqRef.current += 1
      setHistory((prev) => [
        ...prev,
        {
          id: `e-${msgSeqRef.current}`,
          role: 'assistant',
          text:
            locale === 'ar'
              ? 'تعذر الاتصال بالمساعد حالياً.'
              : locale === 'en'
                ? 'Unable to reach the assistant right now.'
                : 'Impossible de joindre l’assistant pour le moment.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    askQuestion(input)
  }

  return (
    <div className="fixed bottom-4 end-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2.5 border border-[#174B2D] bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#10552D]"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center bg-[#E7C85B] text-[#174B2D]">
            <Bot className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>{t('ai.button')}</span>
        </button>
      ) : (
        <div className="fixed inset-x-3 bottom-3 flex h-[78vh] max-h-[540px] flex-col border border-[#DCE4DC] bg-white shadow-2xl sm:static sm:h-[520px] sm:w-[400px]">
          <div className="flex items-center justify-between gap-2 bg-[#176B3A] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <Bot className="h-4 w-4 shrink-0 text-[#E7C85B]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{t('ai.title')}</p>
                <p className="truncate text-[11px] text-[#D8ECD9]">
                  {t('ai.subtitle')}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={startNewChat}
                disabled={loading}
                title={NEW_CHAT_LABEL[locale]}
                className="inline-flex items-center gap-1 border border-white/25 bg-white/10 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{NEW_CHAT_LABEL[locale]}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('common.close')}
                className="p-1.5 text-white/80 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            key={chatSessionKey}
            className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAF7] p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 text-xs leading-5 ${
                  msg.role === 'user'
                    ? 'ms-8 border border-[#176B3A] bg-[#176B3A] text-white'
                    : 'me-4 border border-[#DCE4DC] bg-white text-[#17251C]'
                }`}
              >
                <p dir="auto" className="whitespace-pre-wrap">
                  {msg.text}
                </p>

                {msg.redactionsCount && msg.redactionsCount > 0 ? (
                  <p className="mt-2 flex items-center gap-1.5 border-t border-[#E5EBE5] pt-1.5 text-[11px] font-medium text-[#80691C]">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {t('ai.privacyMask').replace(
                        '{n}',
                        String(msg.redactionsCount)
                      )}{' '}
                      ({msg.detectedTypes?.join(', ')})
                    </span>
                  </p>
                ) : null}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 border-t border-[#E5EBE5] pt-1.5 text-[11px] text-[#718075]">
                    <span className="font-semibold text-[#174B2D]">
                      {t('ai.sources')} :{' '}
                    </span>
                    {msg.sources.join(' · ')}
                  </div>
                )}
              </div>
            ))}

            {history.length === 0 && (
              <div className="space-y-1.5 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D963F]">
                  {COMMON_QUESTIONS_TITLE[locale]}
                </p>
                {SUGGESTED_QUESTIONS[locale].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="block w-full border border-[#D5DED6] bg-white px-3 py-2 text-start text-xs text-[#174B2D] transition hover:bg-[#EDF5EC]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t border-[#E5EBE5] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('ai.placeholder')}
              maxLength={500}
              className="min-h-[40px] flex-1 border border-[#D5DED6] px-3 py-2 text-xs outline-none focus:border-[#176B3A]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('ai.send')}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
