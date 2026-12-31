'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import LanguageSwitcher from '@/components/language-switcher'

const LegalDocumentViewer = dynamic(
  () => import('@/components/legal-document-viewer'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-40 items-center justify-center border border-[#DCE4DC] bg-[#F8FAF7] text-sm text-[#718075]">
        ...
      </div>
    ),
  }
)

type AccountType = 'client' | 'prospect'
type RegistrationStep = 'details' | 'otp' | 'policy' | 'legal' | 'success'

const inputClass =
  'mt-1.5 min-h-[44px] w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm text-[#17251C] placeholder:text-[#89958C] outline-none transition focus:border-[#267747] focus:ring-2 focus:ring-[#267747]/15'

const labelClass = 'text-sm font-medium text-[#26392D]'

const WILAYAS = [
  'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Béjaïa', 'Biskra',
  'Béchar', 'Blida', 'Bouira', 'Tamanrasset', 'Tébessa', 'Tlemcen', 'Tiaret',
  'Tizi Ouzou', 'Alger', 'Djelfa', 'Jijel', 'Sétif', 'Saïda', 'Skikda',
  'Sidi Bel Abbès', 'Annaba', 'Guelma', 'Constantine', 'Médéa', 'Mostaganem',
  'M’Sila', 'Mascara', 'Ouargla', 'Oran', 'El Bayadh', 'Illizi',
  'Bordj Bou Arréridj', 'Boumerdès', 'El Tarf', 'Tindouf', 'Tissemsilt',
  'El Oued', 'Khenchela', 'Souk Ahras', 'Tipaza', 'Mila', 'Aïn Defla', 'Naâma',
  'Aïn Témouchent', 'Ghardaïa', 'Relizane',
]

export default function RegisterPage() {
  const supabase = createClient()
  const { t } = useLanguage()

  const [accountType, setAccountType] = useState<AccountType>('client')
  const [step, setStep] = useState<RegistrationStep>('details')
  const [resuming, setResuming] = useState(true)

  const [policyNumber, setPolicyNumber] = useState('')
  const [policyholderName, setPolicyholderName] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [wilaya, setWilaya] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')

  const [loading, setLoading] = useState(false)
  const [messageKey, setMessageKey] = useState('')
  const [error, setError] = useState('')

  const [legalRead, setLegalRead] = useState(false)
  const [showConsentModal, setShowConsentModal] = useState(false)
  const [consentChecked, setConsentChecked] = useState(false)

  useEffect(() => {
    let active = true

    async function checkIncompleteSession() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user || !active) {
          if (active) setResuming(false)
          return
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('requested_account_type, client_verified_at')
          .eq('id', user.id)
          .maybeSingle()

        const { data: ack } = await supabase
          .from('terms_acceptances')
          .select('id')
          .eq('user_id', user.id)
          .eq('document_type', 'legal_reference_acknowledgement')
          .eq('consent_given', true)
          .limit(1)

        const hasAck = Array.isArray(ack) && ack.length > 0

        if (!active) return

        if (profile) {
          const type: AccountType =
            profile.requested_account_type === 'prospect' ? 'prospect' : 'client'
          setAccountType(type)
          setEmail(user.email || '')

          if (type === 'client' && !profile.client_verified_at) {
            setStep('policy')
            setMessageKey('reg.msgResumePolicy')
          } else if (!hasAck) {
            setStep('legal')
            setMessageKey('reg.msgResumeLegal')
          } else {
            setStep('success')
          }
        }
      } catch (resumeError) {
        console.error('Resume registration check failed:', resumeError)
      } finally {
        if (active) setResuming(false)
      }
    }

    checkIncompleteSession()
    return () => {
      active = false
    }
  }, [supabase])

  async function sendOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessageKey('')

    if (password && password.length < 8) {
      setError(t('reg.errPassMin'))
      return
    }

    if (password && password !== confirmPassword) {
      setError(t('reg.errPassMatch'))
      return
    }

    setLoading(true)
    const normalizedEmail = email.trim().toLowerCase()

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
          wilaya,
          date_of_birth: dateOfBirth || null,
          requested_account_type: accountType,
        },
      },
    })

    setLoading(false)

    if (otpError) {
      setError(otpError.message)
      return
    }

    setEmail(normalizedEmail)
    setStep('otp')
    setMessageKey('reg.msgOtpSent')
  }

  async function verifyOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessageKey('')

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp.trim(),
      type: 'email',
    })

    if (verifyError) {
      setLoading(false)
      setError(t('login.errOtpInvalid'))
      return
    }

    if (password) {
      await supabase.auth.updateUser({ password })
    }

    setLoading(false)
    setMessageKey('reg.msgEmailVerified')
    setStep(accountType === 'client' ? 'policy' : 'legal')
  }

  async function verifyPolicy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessageKey('')

    const { data, error: rpcError } = await supabase.rpc(
      'verify_and_link_policy',
      {
        p_policy_number: policyNumber.trim(),
        p_client_name: policyholderName.trim(),
      }
    )

    setLoading(false)

    if (rpcError || data !== true) {
      setError(rpcError?.message || t('reg.errPolicyVerify'))
      return
    }

    setMessageKey('reg.msgPolicyLinked')
    setStep('legal')
  }

  async function saveLegalConsent() {
    if (!legalRead || !consentChecked) return
    setLoading(true)
    setError('')
    setMessageKey('')

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setLoading(false)
      setError(t('reg.errSession'))
      return
    }

    const { error: insertError } = await supabase.rpc(
      'record_legal_acknowledgement',
      {
        p_terms_version: 'laws-18-07-and-25-11-v1',
        p_document_type: 'legal_reference_acknowledgement',
      }
    )

    setLoading(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

    setShowConsentModal(false)
    setConsentChecked(false)
    setMessageKey('reg.msgConsentSaved')
    setStep('success')
  }

  async function resendOTP() {
    setLoading(true)
    setError('')
    setMessageKey('')

    const { error: resendError } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    })

    setLoading(false)
    if (resendError) {
      setError(resendError.message)
      return
    }
    setMessageKey('reg.msgNewCode')
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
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
              href="/login"
              className="text-xs font-semibold text-[#287044] transition hover:text-[#174B2D] sm:text-sm"
            >
              {t('nav.login')}
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-77px)] max-w-7xl items-center gap-10 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <section className="max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            {t('reg.badge')}
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl">
            {t('reg.hero1')}{' '}
            <span className="text-[#6E9E3E]">{t('reg.hero2')}</span>
          </h1>

          <p className="mt-4 max-w-md text-sm leading-7 text-[#59685E] sm:text-base">
            {t('reg.heroDesc')}
          </p>

          <div className="mt-8 border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
            <p className="text-sm font-medium text-[#65551D]">
              {t('brand.slogan')}
            </p>
          </div>
        </section>

        <section className="w-full max-w-xl justify-self-center border border-[#DCE4DC] bg-white shadow-[0_8px_30px_rgba(23,75,45,0.06)]">
          <div className="border-b border-[#E5EBE5] px-5 py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {step === 'details' && t('reg.stepDetailsTag')}
              {step === 'otp' && t('reg.stepOtpTag')}
              {step === 'policy' && t('reg.stepPolicyTag')}
              {step === 'legal' && t('reg.stepLegalTag')}
              {step === 'success' && t('reg.stepSuccessTag')}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#174B2D]">
              {step === 'details' && t('reg.stepDetailsTitle')}
              {step === 'otp' && t('reg.stepOtpTitle')}
              {step === 'policy' && t('reg.stepPolicyTitle')}
              {step === 'legal' && t('reg.stepLegalTitle')}
              {step === 'success' && t('reg.stepSuccessTitle')}
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {step === 'details' && t('reg.stepDetailsSub')}
              {step === 'otp' && t('reg.stepOtpSub')}
              {step === 'policy' && t('reg.stepPolicySub')}
              {step === 'legal' && t('reg.stepLegalSub')}
              {step === 'success' && t('reg.stepSuccessSub')}
            </p>
          </div>

          <div className="px-5 py-6 sm:px-8 sm:py-7">
            {resuming ? (
              <div className="py-10 text-center text-sm text-[#718075]">
                {t('reg.checkingSession')}
              </div>
            ) : (
              <>
                {error && (
                  <div
                    role="alert"
                    className="mb-5 border border-[#E9C5BD] bg-[#FFF1ED] px-4 py-3 text-sm text-[#A33C28]"
                  >
                    {error}
                  </div>
                )}

                {messageKey && (
                  <div
                    role="status"
                    className="mb-5 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#28613B]"
                  >
                    {t(messageKey)}
                  </div>
                )}

                {step === 'details' && (
                  <form onSubmit={sendOTP} className="space-y-5">
                    <div>
                      <label className={labelClass}>{t('reg.areYouClient')}</label>
                      <div className="mt-2 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setAccountType('client')}
                          className={`border px-4 py-3 text-start text-sm transition ${
                            accountType === 'client'
                              ? 'border-[#267747] bg-[#EDF5EC] text-[#174B2D] ring-1 ring-[#267747]'
                              : 'border-[#DCE4DC] bg-white text-[#68766C] hover:border-[#8EAE91]'
                          }`}
                        >
                          <span className="block font-semibold">
                            {t('reg.yesClient')}
                          </span>
                          <span className="mt-1 block text-xs opacity-75">
                            {t('reg.yesClientSub')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAccountType('prospect')}
                          className={`border px-4 py-3 text-start text-sm transition ${
                            accountType === 'prospect'
                              ? 'border-[#267747] bg-[#EDF5EC] text-[#174B2D] ring-1 ring-[#267747]'
                              : 'border-[#DCE4DC] bg-white text-[#68766C] hover:border-[#8EAE91]'
                          }`}
                        >
                          <span className="block font-semibold">
                            {t('reg.noProspect')}
                          </span>
                          <span className="mt-1 block text-xs opacity-75">
                            {t('reg.noProspectSub')}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>{t('reg.firstName')}</label>
                        <input
                          className={inputClass}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          autoComplete="given-name"
                          required
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{t('reg.lastName')}</label>
                        <input
                          className={inputClass}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          autoComplete="family-name"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>{t('reg.phone')}</label>
                      <input
                        className={inputClass}
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0550 00 00 00"
                        autoComplete="tel"
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass}>{t('reg.wilaya')}</label>
                      <select
                        className={inputClass}
                        value={wilaya}
                        onChange={(e) => setWilaya(e.target.value)}
                        required
                      >
                        <option value="">{t('reg.selectWilaya')}</option>
                        {WILAYAS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>
                        {t('reg.dob')}{' '}
                        <span className="font-normal text-[#89958C]">
                          {t('common.optional')}
                        </span>
                      </label>
                      <input
                        className={inputClass}
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        {t('login.emailLabel')} *
                      </label>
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

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          {t('login.passwordLabel')}{' '}
                          <span className="font-normal text-[#89958C]">
                            {t('common.optional')}
                          </span>
                        </label>
                        <input
                          className={inputClass}
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete="new-password"
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {t('reg.confirmPassword')}
                        </label>
                        <input
                          className={inputClass}
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          autoComplete="new-password"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
                    >
                      <span>{loading ? t('common.sending') : t('reg.continue')}</span>
                      {!loading && <ArrowRight className="h-4 w-4" />}
                    </button>
                  </form>
                )}

                {step === 'otp' && (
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
                      {loading ? t('login.verifying') : t('reg.verifyEmailBtn')}
                    </button>

                    <div className="flex flex-col items-center gap-3 text-sm">
                      <button
                        type="button"
                        onClick={resendOTP}
                        disabled={loading}
                        className="font-semibold text-[#287044] underline underline-offset-4 hover:text-[#174B2D]"
                      >
                        {t('login.resendOtp')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStep('details')
                          setOtp('')
                          setError('')
                          setMessageKey('')
                        }}
                        className="text-[#718075] hover:text-[#26392D]"
                      >
                        {t('reg.editInfo')}
                      </button>
                    </div>
                  </form>
                )}

                {step === 'policy' && (
                  <form onSubmit={verifyPolicy} className="space-y-5">
                    <div>
                      <label className={labelClass}>{t('reg.policyNumber')}</label>
                      <input
                        className={inputClass}
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value)}
                        placeholder="POL-2025-000001"
                        autoComplete="off"
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass}>{t('reg.holderName')}</label>
                      <input
                        className={inputClass}
                        value={policyholderName}
                        onChange={(e) => setPolicyholderName(e.target.value)}
                        autoComplete="name"
                        required
                      />
                    </div>

                    <div className="border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
                      <p className="text-xs leading-5 text-[#65551D]">
                        {t('reg.policyNote')}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="min-h-[46px] w-full bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
                    >
                      {loading ? t('login.verifying') : t('reg.verifyPolicyBtn')}
                    </button>
                  </form>
                )}

                {step === 'legal' && (
                  <div className="space-y-5">
                    <div className="border border-[#E7C85B] bg-[#FFFBEA] p-4">
                      <p className="text-sm font-semibold text-[#174B2D]">
                        {t('reg.legalBannerTitle')}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#65551D]">
                        {t('reg.legalBannerBody')}
                      </p>
                    </div>

                    <LegalDocumentViewer
                      onReadingComplete={() => setLegalRead(true)}
                    />

                    <button
                      type="button"
                      disabled={!legalRead || loading}
                      onClick={() => {
                        setError('')
                        setConsentChecked(false)
                        setShowConsentModal(true)
                      }}
                      className="min-h-[46px] w-full bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-40"
                    >
                      {legalRead ? t('reg.continue') : t('reg.legalReadAll')}
                    </button>

                    <p className="text-center text-xs leading-5 text-[#89958C]">
                      {t('reg.legalHint')}
                    </p>
                  </div>
                )}

                {step === 'success' && (
                  <div className="py-5 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center border border-[#D5E6D5] bg-[#EFF7ED] text-[#267747]">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#174B2D]">
                      {t('reg.readyTitle')}
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#718075]">
                      {accountType === 'client'
                        ? t('reg.readyClient')
                        : t('reg.readyProspect')}
                    </p>
                    <div className="mt-7">
                      <Link
                        href="/dashboard"
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D]"
                      >
                        <span>{t('reg.goDashboard')}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="border-t border-[#E5EBE5] bg-[#FAFBF9] px-6 py-4 text-center sm:px-8">
            <p className="text-xs text-[#89958C]">{t('common.footer')}</p>
          </div>
        </section>
      </div>

      {showConsentModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251A]/60 px-4 py-6"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="consent-title"
            className="w-full max-w-md border border-[#DCE4DC] bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center border border-[#D5E6D5] bg-[#EFF7ED] text-[#267747]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 id="consent-title" className="text-xl font-bold text-[#174B2D]">
              {t('reg.consentTitle')}
            </h3>
            <p className="mt-3 text-sm leading-6 text-[#59685E]">
              {t('reg.consentBody')}
            </p>
            <p className="mt-3 text-xs leading-5 text-[#89958C]">
              {t('reg.consentDisclaimer')}
            </p>

            <label className="mt-5 flex cursor-pointer items-start gap-3 border border-[#DCE4DC] bg-[#F8FAF7] p-4">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#176B3A]"
              />
              <span className="text-sm leading-5 text-[#26392D]">
                {t('reg.consentCheckbox')}
              </span>
            </label>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setShowConsentModal(false)
                  setConsentChecked(false)
                }}
                className="min-h-[44px] flex-1 border border-[#D5DED6] bg-white px-4 py-3 text-sm font-semibold text-[#59685E] hover:bg-[#F4F6F2]"
              >
                {t('common.back')}
              </button>
              <button
                type="button"
                disabled={!consentChecked || loading}
                onClick={saveLegalConsent}
                className="min-h-[44px] flex-1 bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#10552D] disabled:opacity-40"
              >
                {loading ? t('common.saving') : t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
