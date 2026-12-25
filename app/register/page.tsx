
'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import dynamic from 'next/dynamic'
import { createClient } from '@/lib/supabase/client'

const LegalDocumentViewer = dynamic(
  () => import('@/components/legal-document-viewer'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-40 items-center justify-center border border-[#DCE4DC] bg-[#F8FAF7] text-sm text-[#718075]">
        Loading legal documents...
      </div>
    ),
  }
)
type AccountType = 'client' | 'prospect'

type RegistrationStep =
  | 'details'
  | 'otp'
  | 'policy'
  | 'legal'
  | 'success'

const inputClass =
  'mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-3 text-sm text-[#17251C] placeholder:text-[#89958C] outline-none transition focus:border-[#267747] focus:ring-2 focus:ring-[#267747]/15'

const labelClass = 'text-sm font-medium text-[#26392D]'

export default function RegisterPage() {
  const supabase = createClient()

  const [accountType, setAccountType] = useState<AccountType>('client')
  const [step, setStep] = useState<RegistrationStep>('details')

  // Policy information
  const [policyNumber, setPolicyNumber] = useState('')
  const [policyholderName, setPolicyholderName] = useState('')

  // Personal information
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [wilaya, setWilaya] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')

  // General states
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Legal acknowledgement states
  const [legalRead, setLegalRead] = useState(false)
  const [showConsentModal, setShowConsentModal] = useState(false)
  const [consentChecked, setConsentChecked] = useState(false)

  // STEP 1: Send email verification code
  async function sendOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    const normalizedEmail = email.trim().toLowerCase()

    const { error } = await supabase.auth.signInWithOtp({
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

    if (error) {
      setError(error.message)
      return
    }

    setEmail(normalizedEmail)
    setStep('otp')
    setMessage('Your verification code has been sent.')
  }

  // STEP 2: Verify email OTP
  async function verifyOTP(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp.trim(),
      type: 'email',
    })

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('Your email has been verified successfully.')

    if (accountType === 'client') {
      setStep('policy')
    } else {
      setStep('legal')
    }
  }

  // STEP 3: Verify GAM policy through secure Supabase RPC
  async function verifyPolicy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    const { data, error } = await supabase.rpc(
      'verify_and_link_policy',
      {
        p_policy_number: policyNumber.trim(),
        p_client_name: policyholderName.trim(),
      }
    )

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    if (data !== true) {
      setError('Policy verification failed. Please check your details.')
      return
    }

    setMessage('Your policy has been successfully verified.')
    setStep('legal')
  }

  // STEP 4: Save temporary legal-document acknowledgement
  async function saveLegalConsent() {
    if (!legalRead || !consentChecked) return

    setLoading(true)
    setError('')
    setMessage('')

    // Retrieve the currently authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setLoading(false)
      setError('Your session could not be verified. Please sign in again.')
      return
    }

    // Record acknowledgement separately from official GAM terms
    const { error: insertError } = await supabase
      .from('terms_acceptances')
      .insert({
        user_id: user.id,
        document_type: 'legal_reference_acknowledgement',
        terms_version: 'prototype-law-reference-2026-12-12',
        consent_given: true,
      })

    setLoading(false)

    if (insertError) {
      setError(
        `Unable to save your acknowledgement: ${insertError.message}`
      )
      return
    }

    setShowConsentModal(false)
    setConsentChecked(false)
    setMessage('Your acknowledgement has been recorded.')
    setStep('success')
  }

  // Resend email verification code
  async function resendOTP() {
    setLoading(true)
    setError('')
    setMessage('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    })

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('A new verification code has been sent.')
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">

      {/* Top brand bar */}
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black tracking-tight text-white">
              GAM
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">Espace client</p>
            </div>
          </div>

          <span className="hidden text-xs font-medium text-[#607166] sm:block">
            Votre protection est notre engagement
          </span>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-77px)] max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">

        {/* Intro panel */}
        <section className="max-w-lg">
          <div className="mb-6 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            Votre espace, en toute simplicité
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl">
            Bienvenue dans votre
            <span className="text-[#6E9E3E]"> espace GAM.</span>
          </h1>

          <p className="mt-5 max-w-md text-base leading-7 text-[#59685E]">
            Gérez vos contrats, suivez vos demandes et accédez à vos services
            d’assurance depuis un seul espace sécurisé.
          </p>

          <div className="mt-9 space-y-5">
            {[
              ['01', 'Vos contrats', 'Retrouvez vos informations d’assurance.'],
              ['02', 'Vos déclarations', 'Suivez vos demandes et déclarations.'],
              ['03', 'Vos services', 'Accédez aux services utiles de GAM.'],
            ].map(([number, title, description]) => (
              <div key={number} className="flex items-start gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#D5E2D4] bg-white text-xs font-bold text-[#287044]">
                  {number}
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    {title}
                  </p>
                  <p className="mt-1 text-sm text-[#718075]">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
            <p className="text-sm font-medium text-[#65551D]">
              Un espace conçu pour vous accompagner au quotidien.
            </p>
          </div>
        </section>

        {/* Registration card */}
        <section className="w-full max-w-xl justify-self-center border border-[#DCE4DC] bg-white shadow-[0_8px_30px_rgba(23,75,45,0.06)]">

          {/* Card heading */}
          <div className="border-b border-[#E5EBE5] px-6 py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {step === 'details' && 'Créer un compte'}
              {step === 'otp' && 'Vérification'}
              {step === 'policy' && 'Vérification du contrat'}
              {step === 'legal' && 'Documents juridiques'}
              {step === 'success' && 'Confirmation'}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#174B2D]">
              {step === 'details' && 'Rejoignez votre espace client'}
              {step === 'otp' && 'Vérifiez votre adresse e-mail'}
              {step === 'policy' && 'Vérifiez votre contrat GAM'}
              {step === 'legal' && 'Consultez les documents de référence'}
              {step === 'success' && 'Vérification réussie !'}
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {step === 'details' &&
                'Renseignez vos informations pour commencer.'}

              {step === 'otp' &&
                'Saisissez le code à 6 chiffres envoyé à votre adresse e-mail.'}

              {step === 'policy' &&
                'Entrez les informations figurant sur votre contrat d’assurance.'}

              {step === 'legal' &&
                'Veuillez consulter les deux documents jusqu’à leur dernière page.'}

              {step === 'success' &&
                'Votre inscription a passé les étapes de vérification.'}
            </p>
          </div>

          <div className="px-6 py-7 sm:px-8">

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="mb-5 border border-[#E9C5BD] bg-[#FFF1ED] px-4 py-3 text-sm text-[#A33C28]"
              >
                {error}
              </div>
            )}

            {/* Success / information message */}
            {message && (
              <div
                role="status"
                className="mb-5 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#28613B]"
              >
                {message}
              </div>
            )}

            {/* STEP 1: Personal details */}
            {step === 'details' && (
              <form onSubmit={sendOTP} className="space-y-5">

                <div>
                  <label className={labelClass}>Type de compte</label>

                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAccountType('client')}
                      className={`border px-4 py-3 text-left text-sm transition ${
                        accountType === 'client'
                          ? 'border-[#267747] bg-[#EDF5EC] text-[#174B2D] ring-1 ring-[#267747]'
                          : 'border-[#DCE4DC] bg-white text-[#68766C] hover:border-[#8EAE91]'
                      }`}
                    >
                      <span className="block font-semibold">Client GAM</span>
                      <span className="mt-1 block text-xs opacity-75">
                        J’ai déjà un contrat
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountType('prospect')}
                      className={`border px-4 py-3 text-left text-sm transition ${
                        accountType === 'prospect'
                          ? 'border-[#267747] bg-[#EDF5EC] text-[#174B2D] ring-1 ring-[#267747]'
                          : 'border-[#DCE4DC] bg-white text-[#68766C] hover:border-[#8EAE91]'
                      }`}
                    >
                      <span className="block font-semibold">Prospect</span>
                      <span className="mt-1 block text-xs opacity-75">
                        Je découvre GAM
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Prénom</label>
                    <input
                      className={inputClass}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Votre prénom"
                      autoComplete="given-name"
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Nom</label>
                    <input
                      className={inputClass}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Votre nom"
                      autoComplete="family-name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Numéro de téléphone</label>
                  <input
                    className={inputClass}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex. 0550 00 00 00"
                    autoComplete="tel"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Wilaya</label>
                  <select
                    className={inputClass}
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    required
                  >
                    <option value="">Sélectionnez votre wilaya</option>
                    {[
                      'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi',
                      'Batna', 'Béjaïa', 'Biskra', 'Béchar',
                      'Blida', 'Bouira', 'Tamanrasset', 'Tébessa',
                      'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger',
                      'Djelfa', 'Jijel', 'Sétif', 'Saïda',
                      'Skikda', 'Sidi Bel Abbès', 'Annaba', 'Guelma',
                      'Constantine', 'Médéa', 'Mostaganem', 'M’Sila',
                      'Mascara', 'Ouargla', 'Oran', 'El Bayadh',
                      'Illizi', 'Bordj Bou Arréridj', 'Boumerdès',
                      'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued',
                      'Khenchela', 'Souk Ahras', 'Tipaza', 'Mila',
                      'Aïn Defla', 'Naâma', 'Aïn Témouchent',
                      'Ghardaïa', 'Relizane',
                    ].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Date de naissance{' '}
                    <span className="font-normal text-[#89958C]">
                      (facultatif)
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
                  {loading ? 'Envoi en cours...' : 'Continuer'}
                  {!loading && <span className="ml-2">→</span>}
                </button>

                <p className="text-center text-xs leading-5 text-[#89958C]">
                  En continuant, vous pourrez vérifier votre adresse e-mail
                  avant de terminer votre inscription.
                </p>
              </form>
            )}

            {/* STEP 2: OTP verification */}
            {step === 'otp' && (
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
                  {loading ? 'Vérification...' : 'Vérifier mon e-mail'}
                </button>

                <div className="flex flex-col items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={resendOTP}
                    disabled={loading}
                    className="font-semibold text-[#287044] underline decoration-[#B8D0B9] underline-offset-4 hover:text-[#174B2D] disabled:opacity-50"
                  >
                    Renvoyer le code
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('details')
                      setOtp('')
                      setError('')
                      setMessage('')
                    }}
                    className="text-[#718075] hover:text-[#26392D]"
                  >
                    Modifier mes informations
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Policy verification */}
            {step === 'policy' && (
              <form onSubmit={verifyPolicy} className="space-y-5">

                <div>
                  <label className={labelClass}>Numéro de police</label>
                  <input
                    className={inputClass}
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="Entrez votre numéro de police"
                    autoComplete="off"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Nom complet du souscripteur
                  </label>
                  <input
                    className={inputClass}
                    value={policyholderName}
                    onChange={(e) => setPolicyholderName(e.target.value)}
                    placeholder="Nom figurant sur votre contrat"
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
                  <p className="text-xs leading-5 text-[#65551D]">
                    Veuillez utiliser les informations exactement comme elles
                    apparaissent sur votre contrat d’assurance.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#176B3A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D] focus:outline-none focus:ring-2 focus:ring-[#176B3A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Vérification...' : 'Vérifier mon contrat'}
                </button>
              </form>
            )}

            {/* STEP 4: Legal documents */}
            {step === 'legal' && (
              <div className="space-y-5">

                <div className="border border-[#E7C85B] bg-[#FFFBEA] p-4">
                  <p className="text-sm font-semibold text-[#174B2D]">
                    Documents temporaires du prototype
                  </p>

                  <p className="mt-2 text-xs leading-5 text-[#65551D]">
                    Les documents suivants sont des textes législatifs de
                    référence. Ils ne remplacent pas les conditions générales
                    contractuelles officielles de GAM Assurance. Cette étape
                    enregistre uniquement un accusé de consultation dans le
                    cadre du prototype.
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
                  className="w-full bg-[#176B3A] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D] focus:outline-none focus:ring-2 focus:ring-[#176B3A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {legalRead
                    ? 'Continuer'
                    : 'Veuillez consulter les deux documents'}
                </button>

                <p className="text-center text-xs leading-5 text-[#89958C]">
                  Le bouton sera activé après avoir atteint la fin des deux
                  documents.
                </p>
              </div>
            )}

            {/* STEP 5: Success */}
            {step === 'success' && (
              <div className="py-5 text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center border border-[#D5E6D5] bg-[#EFF7ED] text-3xl text-[#267747]">
                  ✓
                </div>

                <h3 className="mt-5 text-lg font-bold text-[#174B2D]">
                  Vérification réussie
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#718075]">
                  {accountType === 'client'
                    ? 'Votre adresse e-mail et votre contrat ont été vérifiés.'
                    : 'Votre adresse e-mail a été confirmée.'}
                  {' '}
                  Votre accusé de consultation des documents de référence a
                  également été enregistré.
                </p>

                <div className="mt-6 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-left">
                  <p className="text-xs font-semibold text-[#28613B]">
                    Prochaine étape
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#59685E]">
                    La finalisation de votre inscription et l’accès à votre
                    espace personnel seront disponibles dans les prochaines
                    étapes du prototype.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Card footer */}
          <div className="border-t border-[#E5EBE5] bg-[#FAFBF9] px-6 py-4 text-center sm:px-8">
            <p className="text-xs text-[#89958C]">
              Impact GAM · Espace client sécurisé
            </p>
          </div>
        </section>
      </div>

      {/* Separate consent confirmation modal */}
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
            <div className="mb-4 flex h-12 w-12 items-center justify-center border border-[#D5E6D5] bg-[#EFF7ED] text-xl text-[#267747]">
              ✓
            </div>

            <h3
              id="consent-title"
              className="text-xl font-bold text-[#174B2D]"
            >
              Confirmation de consultation
            </h3>

            <p className="mt-3 text-sm leading-6 text-[#59685E]">
              Vous êtes sur le point de confirmer que vous avez consulté les
              deux documents juridiques de référence présentés dans ce
              prototype.
            </p>

            <p className="mt-3 text-xs leading-5 text-[#89958C]">
              Cette confirmation ne constitue pas une acceptation des
              conditions générales contractuelles officielles de GAM Assurance.
            </p>

            <label className="mt-5 flex cursor-pointer items-start gap-3 border border-[#DCE4DC] bg-[#F8FAF7] p-4">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#176B3A]"
              />

              <span className="text-sm leading-5 text-[#26392D]">
                Je confirme avoir consulté les deux documents de référence
                présentés dans ce prototype.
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
                className="flex-1 border border-[#D5DED6] bg-white px-4 py-3 text-sm font-semibold text-[#59685E] hover:bg-[#F4F6F2] disabled:opacity-50"
              >
                Retour
              </button>

              <button
                type="button"
                disabled={!consentChecked || loading}
                onClick={saveLegalConsent}
                className="flex-1 bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#10552D] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? 'Enregistrement...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
