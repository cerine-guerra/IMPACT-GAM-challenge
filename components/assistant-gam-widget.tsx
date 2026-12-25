'use client'

import { useState, type FormEvent } from 'react'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  sources?: string[]
  redactionsCount?: number
  detectedTypes?: string[]
  escalationSuggested?: boolean
}

const SUGGESTED_QUESTIONS = [
  'Quelles sont les étapes pour déclarer un sinistre ?',
  'Quelles pièces justificatives sont attendues ?',
  'Comment fonctionne le renouvellement à 10 jours ?',
  'Quel est le rôle de l’IA dans Impact GAM ?',
]

export default function AssistantGamWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Bonjour, je suis l’Assistant GAM. Posez-moi vos questions sur les procédures GAM (sinistres, pièces attendues, renouvellement, devis, agences, carnet véhicule). Vos identifiants personnels sont automatiquement masqués avant traitement (lois 18-07 et 25-11).',
      sources: ['Passerelle IA privée — Base documentaire GAM'],
    },
  ])

  async function askQuestion(questionText: string) {
    const trimmed = questionText.trim()
    if (!trimmed || loading) return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      })

      const data = await response.json()

      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data.error || 'Assistant momentanément indisponible.',
          },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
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
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Impossible de joindre l’assistant pour le moment.',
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
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 border border-[#174B2D] bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#10552D]"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center bg-[#E7C85B] text-xs font-black text-[#174B2D]">
            IA
          </span>
          <span>Assistant GAM</span>
        </button>
      ) : (
        <div className="flex h-[520px] w-[350px] max-w-[calc(100vw-2rem)] flex-col border border-[#DCE4DC] bg-white shadow-2xl sm:w-[400px]">
          <div className="flex items-center justify-between bg-[#176B3A] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Assistant GAM (IA privée)</p>
              <p className="text-[11px] text-[#D8ECD9]">
                Masquage PII actif · Base documentaire GAM
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer l’assistant"
              className="px-2 py-1 text-lg text-white/80 hover:text-white"
            >
              ×
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAF7] p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 text-xs leading-5 ${
                  msg.role === 'user'
                    ? 'ml-8 border border-[#176B3A] bg-[#176B3A] text-white'
                    : 'mr-4 border border-[#DCE4DC] bg-white text-[#17251C]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.redactionsCount && msg.redactionsCount > 0 ? (
                  <p className="mt-2 border-t border-[#E5EBE5] pt-1.5 text-[11px] font-medium text-[#80691C]">
                    🔒 Confidentialité : {msg.redactionsCount} donnée(s) sensible(s)
                    masquée(s) automatiquement ({msg.detectedTypes?.join(', ')}).
                  </p>
                ) : null}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 border-t border-[#E5EBE5] pt-1.5 text-[11px] text-[#718075]">
                    <span className="font-semibold text-[#174B2D]">Sources : </span>
                    {msg.sources.join(' · ')}
                  </div>
                )}
              </div>
            ))}

            {messages.length <= 1 && (
              <div className="space-y-1.5 pt-2">
                <p className="text-[11px] font-semibold text-[#718075]">
                  Questions fréquentes :
                </p>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="block w-full border border-[#D5DED6] bg-white px-3 py-2 text-left text-xs text-[#174B2D] transition hover:bg-[#EDF5EC]"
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
              placeholder="Posez votre question..."
              maxLength={500}
              className="flex-1 border border-[#D5DED6] px-3 py-2 text-xs outline-none focus:border-[#176B3A]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
            >
              {loading ? '...' : 'Envoyer'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
