'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, KeyRound, Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/lib/i18n'
import LanguageSwitcher from '@/components/language-switcher'

type AuthMode = 'otp' | 'password'
type LoginStep = 'email' | 'otp'

const inputClass =
  'mt-1.5 min-h-[44px] w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm text-[#17251C] placeholder:text-[#89958C] outline-none transition focus:border-[#267747] focus:ring-2 focus:ring-[#267747]/15'

const labelClass = 'text-sm font-medium text-[#26392D]'

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()
  const { locale, t } = useLanguage()

  const [mode, setMode] = useState<AuthMode>('otp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<LoginStep>('email')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function redirectAfterLogin() {
    const { data: roleInfo, error: roleError } = await supabase.rpc(
      'get_my_portal_role'
    )

    if (roleError) {
      console.error('Role verification error:', roleError.message)
      setError(t('login.errRole'))
      setLoading(false)
      return
    }

    const portalRole = (roleInfo as { role?: string } | null)?.role || 'client'
    setMessage(t('login.msgSuccess'))
    setLoading(false)

    if (portalRole === 'admin') {
      router.replace('/admin')
    } else if (portalRole === 'staff') {
      router.replace('/staff')
    } else if (
      portalRole.startsWith('pending_') ||
      portalRole.startsWith('rejected_') ||
      portalRole.startsWith('revoked_')
    ) {
      router.replace('/pending-approval')
    } else {
      router.replace('/dashboard')
    }

    router.refresh()
  }

  async function requestOTP() {
    setLoading(true)
    setError('')
    setMessage('')

    const normalizedEmail = email.trim().toLowerCase()

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: false },
    })

    setLoading(false)

    if (otpError) {
      setError(otpError.message)
      return
    }

    setEmail(normalizedEmail)
    setStep('otp')
    setMessage(t('login.msgOtpSent'))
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
      setError(t('login.errOtpInvalid'))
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
      setError(t('login.errBadCreds'))
      return
    }

    await redirectAfterLogin()
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      {/* Top brand bar */}
      <header className="sticky top-0 z-40 border-b border-[#E1E8E0] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8 sm:py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#176B3A] text-xs font-black tracking-tight text-white sm:h-11 sm:w-11 sm:text-sm">
              GAM
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">{t('brand.subtitle')}</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/register"
              className="text-xs font-semibold text-[#287044] transition hover:text-[#174B2D] sm:text-sm"
            >
              {t('nav.register')}
            </Link>
          </div>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      {/* Main content */}
      <div className="mx-auto grid min-h-[calc(100vh-77px)] max-w-7xl items-center gap-10 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        {/* Intro panel */}
        <section className="max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            {t('login.badge')}
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl">
            {t('login.title1')}{' '}
            <span className="text-[#6E9E3E]">{t('login.title2')}</span>
          </h1>

          <p className="mt-4 max-w-md text-sm leading-7 text-[#59685E] sm:text-base">
            {t('login.desc')}
          </p>

          <div className="mt-8 border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
            <p className="text-sm font-medium text-[#65551D]">
              {t('brand.slogan')}
            </p>
          </div>
        </section>

        {/* Login card */}
        <section className="w-full max-w-xl justify-self-center border border-[#DCE4DC] bg-white shadow-[0_8px_30px_rgba(23,75,45,0.06)]">
          <div className="border-b border-[#E5EBE5] px-5 py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {mode === 'password'
                ? t('login.tabPassword')
                : t('login.tabOtp')}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#174B2D]">
              {mode === 'otp' && step === 'otp'
                ? t('login.cardOtpTitle')
                : t('login.cardTitle')}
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
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold transition ${
                  mode === 'otp'
                    ? 'bg-white text-[#174B2D] shadow-sm'
                    : 'text-[#718075] hover:text-[#174B2D]'
                }`}
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('login.tabOtp')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('password')
                  setError('')
                  setMessage('')
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold transition ${
                  mode === 'password'
                    ? 'bg-white text-[#174B2D] shadow-sm'
                    : 'text-[#718075] hover:text-[#174B2D]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('login.tabPassword')}</span>
              </button>
            </div>
          </div>

          <div className="px-5 py-6 sm:px-8 sm:py-7">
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

            {mode === 'password' && (
              <form onSubmit={loginWithPassword} className="space-y-5">
                <div>
                  <label className={labelClass}>{t('login.emailLabel')}</label>
                  <input
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    {t('login.passwordLabel')}
                  </label>
                  <input
                    className={inputClass}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('login.passwordPlaceholder')}
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
                >
                  <span>
                    {loading ? t('login.submitting') : t('login.submitPassword')}
                  </span>
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            )}

            {mode === 'otp' && step === 'email' && (
              <form onSubmit={sendOTP} className="space-y-5">
                <div>
                  <label className={labelClass}>{t('login.emailLabel')}</label>
                  <input
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
                >
                  <span>
                    {loading ? t('login.sendingOtp') : t('login.sendOtp')}
                  </span>
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            )}

            {mode === 'otp' && step === 'otp' && (
              <form onSubmit={verifyOTP} className="space-y-5">
                <div className="border border-[#E1E9DF] bg-[#F6F9F4] px-4 py-3">
                  <p className="text-xs text-[#718075]">
                    {t('login.emailLabel')}
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#174B2D]">
                    {email}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>{t('login.otpLabel')}</label>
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
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="min-h-[46px] w-full bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
                >
                  {loading ? t('login.verifying') : t('login.verifyOtp')}
                </button>

                <div className="flex flex-col items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={requestOTP}
                    disabled={loading}
                    className="font-semibold text-[#287044] underline underline-offset-4 hover:text-[#174B2D] disabled:opacity-50"
                  >
                    {t('login.resendOtp')}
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
                    {t('login.changeEmail')}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-2 border-t border-[#E5EBE5] bg-[#FAFBF9] px-6 py-4 text-center sm:px-8">
            <p className="text-xs text-[#89958C]">
              {t('login.noAccount')}{' '}
              <Link
                href="/register"
                className="font-semibold text-[#287044] underline underline-offset-2"
              >
                {t('login.signUpLink')}
              </Link>
            </p>
            <p className="text-xs text-[#89958C]">
              {locale === 'ar'
                ? 'موظف أو مدير في GAM؟'
                : locale === 'en'
                  ? 'GAM Staff or Administrator?'
                  : 'Personnel ou Administrateur GAM ?'}{' '}
              <Link
                href="/register/internal"
                className="font-semibold text-[#174B2D] underline underline-offset-2"
              >
                {locale === 'ar'
                  ? 'طلب حساب داخلي مرخّص'
                  : locale === 'en'
                    ? 'Request authorized internal access'
                    : 'Demander un accès interne autorisé'}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
