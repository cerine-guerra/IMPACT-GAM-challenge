
'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function TestOTP() {
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [loading, setLoading] = useState(false)

  async function sendOTP() {
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      },
    })

    setLoading(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setStep('code')
    setMessage('Verification code sent! Check your inbox.')
  }

  async function verifyOTP() {
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    })

    setLoading(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setMessage('Email verified! You are now authenticated.')
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold">Impact GAM</h1>
        <p className="mt-2 text-gray-500">Email OTP test</p>

        {step === 'email' ? (
          <>
            <label className="mt-8 block text-sm font-medium">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 w-full rounded-lg border p-3"
            />
            <button
              onClick={sendOTP}
              disabled={loading || !email}
              className="mt-4 w-full rounded-lg bg-blue-600 p-3 text-white disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send verification code'}
            </button>
          </>
        ) : (
          <>
            <label className="mt-8 block text-sm font-medium">
              6-digit verification code
            </label>
            <input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="mt-2 w-full rounded-lg border p-3"
            />
            <button
              onClick={verifyOTP}
              disabled={loading || code.length !== 6}
              className="mt-4 w-full rounded-lg bg-blue-600 p-3 text-white disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify code'}
            </button>
          </>
        )}

        {message && (
          <p className="mt-4 text-sm text-gray-700">{message}</p>
        )}
      </div>
    </main>
  )
}
