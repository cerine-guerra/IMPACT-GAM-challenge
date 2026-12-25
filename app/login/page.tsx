/* eslint-disable react/no-unescaped-entities */

'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type AuthMode = 'otp' | 'password'
type LoginStep = 'email' | 'otp'

const inputClass =
  'mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm text-[#17251C] placeholder:text-[#89958C] outline-none transition focus:border-[#267747] focus:ring-2 focus:ring-[#267747]/15'

const labelClass = 'text-sm font-medium text-[#26392D]'

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()

  const [mode, setMode] = useState<AuthMode>('otp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<LoginStep>('email')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function redirectAfterLogin() {
    const { data: isStaff, error: roleError } = await supabase.rpc('is_staff')

    if (roleError) {
      console.error('Staff role verification error:', roleError.message)
      setError('Impossible de vérifier vos autorisations. Veuillez réessayer.')
      setLoading(false)
      return
    }

    setMessage('Connexion réussie ! Redirection en cours...')
    setLoading(false)

    if (isStaff) {
      router.replace('/staff')
    } else {
      router.replace('/dashboard')
    }

    router.refresh()
  }

  // Request login OTP
  async function requestOTP() {
    setLoading(true)
    setError('')
    setMessage('')

    const normalizedEmail = email.trim().toLowerCase()

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: false,
      },
    })

    setLoading(false)

    if (otpError) {
      setError(otpError.message)
      return
    }

    setEmail(normalizedEmail)
    setStep('otp')
    setMessage('Un code de vérification a été envoyé à votre adresse e-mail.')
  }

  async function sendOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await requestOTP()
  }

  async function verifyOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp.trim(),
      type: 'email',
    })

    if (verifyError) {
      setLoading(false)
      setError('Code invalide ou expiré. Veuillez réessayer.')
      return
    }

    await redirectAfterLogin()
  }

  async function loginWithPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (signInError) {
      setLoading(false)
      setError('Adresse e-mail ou mot de passe incorrect.')
      return
    }

    await redirectAfterLogin()
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      {/* Top brand bar */}
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black tracking-tight text-white">
              GAM
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">Espace client</p>
            </div>
          </Link>

          <Link
            href="/register"
            className="text-sm font-semibold text-[#287044] transition hover:text-[#174B2D]"
          >
            Créer un compte
          </Link>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      {/* Main content */}
      <div className="mx-auto grid min-h-[calc(100vh-77px)] max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        {/* Intro panel */}
        <section className="max-w-lg">
          <div className="mb-6 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            Heureux de vous retrouver
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl">
            Retrouvez votre
            <span className="text-[#6E9E3E]"> espace GAM.</span>
          </h1>

          <p className="mt-5 max-w-md text-base leading-7 text-[#59685E]">
            Connectez-vous par code e-mail à 6 chiffres ou par mot de passe pour
            retrouver vos contrats, sinistres, devis et réclamations.
          </p>

          <div className="mt-9 space-y-5">
            {[
              ['01', 'Un accès personnel', 'Retrouvez votre espace en quelques secondes.'],
              ['02', 'Vos contrats et pièces', 'Consultez vos contrats, échéances et documents.'],
              ['03', 'Vos démarches en ligne', 'Pré-déclarations, devis, réclamations et assistance.'],
            ].map(([number, title, description]) => (
              <div key={number} className="flex items-start gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#D5E2D4] bg-white text-xs font-bold text-[#287044]">
                  {number}
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    {title}
                  </p>
                  <p className="mt-1 text-sm text-[#718075]">{description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
            <p className="text-sm font-medium text-[#65551D]">
              Votre protection est notre engagement.
            </p>
          </div>
        </section>

        {/* Login card */}
        <section className="w-full max-w-xl justify-self-center border border-[#DCE4DC] bg-white shadow-[0_8px_30px_rgba(23,75,45,0.06)]">
          {/* Card heading */}
          <div className="border-b border-[#E5EBE5] px-6 py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {mode === 'password'
                ? 'Connexion par mot de passe'
                : step === 'email'
                  ? 'Espace personnel'
                  : 'Vérification'}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#174B2D]">
              {mode === 'password'
                ? 'Connectez-vous à votre compte'
                : step === 'email'
                  ? 'Connectez-vous à votre compte'
                  : 'Vérifiez votre adresse e-mail'}
            </h2>

            {/* Auth mode switch */}
            <div className="mt-5 grid grid-cols-2 border border-[#DCE4DC] bg-[#F4F6F2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('otp')
                  setStep('email')
                  setError('')
                  setMessage('')
                }}
                className={`px-3 py-2 text-xs font-semibold transition ${
                  mode === 'otp'
                    ? 'bg-white text-[#174B2D] shadow-sm'
                    : 'text-[#718075] hover:text-[#174B2D]'
                }`}
              >
                Code e-mail (OTP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('password')
                  setError('')
                  setMessage('')
                }}
                className={`px-3 py-2 text-xs font-semibold transition ${
                  mode === 'password'
                    ? 'bg-white text-[#174B2D] shadow-sm'
                    : 'text-[#718075] hover:text-[#174B2D]'
                }`}
              >
                Mot de passe
              </button>
            </div>
          </div>

          <div className="px-6 py-7 sm:px-8">
            {error && (
              <div
                role="alert"
                className="mb-5 border border-[#E9C5BD] bg-[#FFF1ED] px-4 py-3 text-sm text-[#A33C28]"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                role="status"
                className="mb-5 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#28613B]"
              >
                {message}
              </div>
            )}

            {/* Password login form */}
            {mode === 'password' && (
              <form onSubmit={loginWithPassword} className="space-y-5">
                <div>
                  <label className={labelClass}>Adresse e-mail</label>
                  <input
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemple@email.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Mot de passe</label>
                  <input
                    className={inputClass}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#176B3A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D] focus:outline-none focus:ring-2 focus:ring-[#176B3A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Connexion en cours...' : 'Se connecter'}
                  {!loading && <span className="ml-2">→</span>}
                </button>

                <p className="text-center text-xs leading-5 text-[#89958C]">
                  Vous pouvez également utiliser la connexion par code e-mail à
                  6 chiffres (OTP).
                </p>
              </form>
            )}

            {/* OTP Email step */}
            {mode === 'otp' && step === 'email' && (
              <form onSubmit={sendOTP} className="space-y-5">
                <div>
                  <label className={labelClass}>Adresse e-mail</label>
                  <input
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemple@email.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#176B3A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D] focus:outline-none focus:ring-2 focus:ring-[#176B3A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Envoi en cours...' : 'Recevoir mon code'}
                  {!loading && <span className="ml-2">→</span>}
                </button>

                <p className="text-center text-xs leading-5 text-[#89958C]">
                  Un code de vérification à 6 chiffres sera envoyé à votre
                  adresse e-mail.
                </p>
              </form>
            )}

            {/* OTP verification step */}
            {mode === 'otp' && step === 'otp' && (
              <form onSubmit={verifyOTP} className="space-y-5">
                <div className="border border-[#E1E9DF] bg-[#F6F9F4] px-4 py-3">
                  <p className="text-xs text-[#718075]">Code envoyé à</p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#174B2D]">
                    {email}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Code de vérification</label>
                  <input
                    className={`${inputClass} text-center text-2xl font-bold tracking-[0.45em]`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="••••••"
                    required
                  />
                  <p className="mt-2 text-xs text-[#89958C]">
                    Entrez les 6 chiffres reçus par e-mail.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-[#176B3A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D] focus:outline-none focus:ring-2 focus:ring-[#176B3A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Vérification...' : 'Se connecter'}
                </button>

                <div className="flex flex-col items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={requestOTP}
                    disabled={loading}
                    className="font-semibold text-[#287044] underline decoration-[#B8D0B9] underline-offset-4 hover:text-[#174B2D] disabled:opacity-50"
                  >
                    Renvoyer le code
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('email')
                      setOtp('')
                      setError('')
                      setMessage('')
                    }}
                    className="text-[#718075] hover:text-[#26392D]"
                  >
                    Modifier mon adresse e-mail
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Card footer */}
          <div className="border-t border-[#E5EBE5] bg-[#FAFBF9] px-6 py-4 text-center sm:px-8">
            <p className="text-xs text-[#89958C]">
              Vous n'avez pas encore de compte ?{' '}
              <Link
                href="/register"
                className="font-semibold text-[#287044] underline underline-offset-2"
              >
                Inscrivez-vous
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
