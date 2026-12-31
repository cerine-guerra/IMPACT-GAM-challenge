'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'
import LanguageSwitcher from '@/components/language-switcher'

const inputClass =
  'mt-1.5 min-h-[44px] w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm text-[#17251C] placeholder:text-[#89958C] outline-none transition focus:border-[#267747] focus:ring-2 focus:ring-[#267747]/15'

const UI: Record<
  Locale,
  {
    tag: string
    title: string
    subtitle: string
    backLogin: string
    securityNotice: string
    roleLabel: string
    roleStaff: string
    roleStaffDesc: string
    roleAdmin: string
    roleAdminDesc: string
    fullName: string
    fullNamePh: string
    department: string
    departmentPh: string
    employeeCode: string
    employeeCodePh: string
    email: string
    password: string
    passwordHint: string
    confirmPassword: string
    submit: string
    submitting: string
    mismatchErr: string
    successTitle: string
    successBody: string
    goStatus: string
  }
> = {
  fr: {
    tag: 'GAM Assurance · Accès Interne Sécurisé',
    title: 'Demande de compte Personnel ou Administrateur',
    subtitle:
      'Créez vos identifiants internes GAM. Aucun accès privilégié n’est accordé tant qu’un administrateur GAM actif n’a pas validé votre compte.',
    backLogin: 'Retour à la connexion',
    securityNotice:
      'Contrôle d’autorisation strict : chaque compte conseiller (Staff) et chaque compte administrateur (Admin) doit être explicitement approuvé par un administrateur GAM existant.',
    roleLabel: 'Rôle interne demandé',
    roleStaff: 'Conseiller / Personnel GAM (Staff)',
    roleStaffDesc: 'Gestion des sinistres, réclamations, devis et renouvellements.',
    roleAdmin: 'Administrateur GAM (Admin)',
    roleAdminDesc:
      'Supervision globale, analytique, journaux d’audit et autorisation des comptes.',
    fullName: 'Nom et prénom',
    fullNamePh: 'Ex. Nadia Mansouri',
    department: 'Agence ou Direction GAM',
    departmentPh: 'Ex. Direction Sinistres · Alger Centre',
    employeeCode: 'Matricule GAM (optionnel)',
    employeeCodePh: 'Ex. GAM-EMP-204',
    email: 'Adresse e-mail professionnelle',
    password: 'Mot de passe sécurisé',
    passwordHint: 'Minimum 10 caractères avec majuscule, minuscule et chiffre.',
    confirmPassword: 'Confirmer le mot de passe',
    submit: 'Soumettre la demande d’autorisation',
    submitting: 'Envoi sécurisé en cours…',
    mismatchErr: 'Les mots de passe ne correspondent pas.',
    successTitle: 'Demande enregistrée — En attente de validation',
    successBody:
      'Votre compte a été créé sans privilèges actifs. Un administrateur GAM a été notifié et doit autoriser votre accès avant votre entrée dans l’espace interne.',
    goStatus: 'Voir le statut de ma demande',
  },
  en: {
    tag: 'GAM Assurance · Secure Internal Access',
    title: 'Staff & Administrator Account Request',
    subtitle:
      'Create your GAM internal credentials. Zero elevated privileges are granted until an active GAM Administrator explicitly authorizes your account.',
    backLogin: 'Back to sign in',
    securityNotice:
      'Strict authorization policy: every Staff account and every new Admin account must be explicitly approved by an existing active GAM Administrator.',
    roleLabel: 'Requested internal role',
    roleStaff: 'GAM Staff Advisor',
    roleStaffDesc: 'Claims triage, customer complaints, quotes, and renewals.',
    roleAdmin: 'GAM Administrator',
    roleAdminDesc:
      'Platform analytics, staff activity tracking, audit logs, and role authorization.',
    fullName: 'Full name',
    fullNamePh: 'e.g. Nadia Mansouri',
    department: 'GAM Agency or Department',
    departmentPh: 'e.g. Claims Department · Algiers',
    employeeCode: 'GAM Employee ID (optional)',
    employeeCodePh: 'e.g. GAM-EMP-204',
    email: 'Work email address',
    password: 'Strong password',
    passwordHint: 'At least 10 characters with uppercase, lowercase, and a number.',
    confirmPassword: 'Confirm password',
    submit: 'Submit authorization request',
    submitting: 'Submitting request…',
    mismatchErr: 'Passwords do not match.',
    successTitle: 'Request submitted — Awaiting Admin authorization',
    successBody:
      'Your account has been created with no elevated access yet. An existing GAM Administrator has been notified to review and approve your request.',
    goStatus: 'View approval status',
  },
  ar: {
    tag: 'GAM للتأمين · الوصول الداخلي الآمن',
    title: 'طلب إنشاء حساب موظف أو مدير',
    subtitle:
      'أنشئ بيانات دخولك الداخلية لدى GAM. لا تُمنح أي صلاحيات إلا بعد مصادقة مدير نشط في GAM على طلبك.',
    backLogin: 'العودة لتسجيل الدخول',
    securityNotice:
      'سياسة تفويض صارمة: يجب اعتماد كل حساب موظف (Staff) وكل حساب مدير جديد (Admin) صراحةً من طرف مدير حالي نشط في GAM.',
    roleLabel: 'الدور الداخلي المطلوب',
    roleStaff: 'مستشار / موظف GAM (Staff)',
    roleStaffDesc: 'معالجة الحوادث، الشكاوى، عروض الأسعار والتجديدات.',
    roleAdmin: 'مدير النظام GAM (Admin)',
    roleAdminDesc: 'التحليلات، متابعة نشاط الموظفين، سجلات التدقيق واعتماد الحسابات.',
    fullName: 'الاسم الكامل',
    fullNamePh: 'مثال: نادية منصوري',
    department: 'الوكالة أو المديرية',
    departmentPh: 'مثال: مديرية الحوادث · الجزائر الوسطى',
    employeeCode: 'الرقم المهني (اختياري)',
    employeeCodePh: 'مثال: GAM-EMP-204',
    email: 'البريد الإلكتروني المهني',
    password: 'كلمة مرور قوية',
    passwordHint: '10 أحرف على الأقل تشمل حرفاً كبيراً وحرفاً صغيراً ورقماً.',
    confirmPassword: 'تأكيد كلمة المرور',
    submit: 'إرسال طلب الاعتماد',
    submitting: 'جارٍ إرسال الطلب…',
    mismatchErr: 'كلمتا المرور غير متطابقتين.',
    successTitle: 'تم تسجيل الطلب — بانتظار موافقة المدير',
    successBody:
      'تم إنشاء حسابك بدون صلاحيات مفعلة حالياً. تم إشعار مديري GAM لمراجعة طلبك والموافقة عليه.',
    goStatus: 'متابعة حالة الطلب',
  },
}

export default function InternalAccessRequestPage() {
  const { locale } = useLanguage()
  const ui = UI[locale]
  const router = useRouter()
  const supabase = createClient()

  const [requestedRole, setRequestedRole] = useState<'staff' | 'admin'>('staff')
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [employeeCode, setEmployeeCode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError(ui.mismatchErr)
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/request-internal-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedRole,
          fullName,
          department,
          employeeCode,
          email,
          password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Unable to submit request.')
        setLoading(false)
        return
      }

      // Sign the applicant in so they can view their pending authorization screen
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      setSubmitted(true)
      setLoading(false)
    } catch {
      setError('Network error while submitting request.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">
      <header className="sticky top-0 z-40 border-b border-[#E1E8E0] bg-white/95 shadow-[0_1px_4px_rgba(23,75,45,0.06)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#176B3A] text-xs font-black text-white">
              GAM
            </div>
            <div>
              <p className="text-sm font-bold text-[#174B2D]">IMPACT GAM</p>
              <p className="text-[11px] text-[#718075]">{ui.tag}</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] hover:underline sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{ui.backLogin}</span>
            </Link>
          </div>
        </div>
        <div className="h-1 bg-[#176B3A]" />
      </header>

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <section className="border border-[#DCE4DC] bg-white p-6 shadow-xs sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            {ui.tag}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#174B2D]">
            {ui.title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#617266]">{ui.subtitle}</p>

          <div className="mt-5 flex items-start gap-2.5 border border-[#CFE0D2] bg-[#EFF7ED] p-3.5 text-xs leading-5 text-[#174B2D]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#176B3A]" aria-hidden="true" />
            <span>{ui.securityNotice}</span>
          </div>

          {submitted ? (
            <div className="mt-6 border border-[#CFE0D2] bg-[#FAFBF9] p-6 text-center">
              <CheckCircle2
                className="mx-auto h-10 w-10 text-[#176B3A]"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-lg font-bold text-[#174B2D]">
                {ui.successTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#526258]">
                {ui.successBody}
              </p>
              <button
                type="button"
                onClick={() => router.push('/pending-approval')}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center bg-[#176B3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
              >
                {ui.goStatus}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <p className="text-sm font-medium text-[#26392D]">
                  {ui.roleLabel}
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setRequestedRole('staff')}
                    className={`cursor-pointer border p-3.5 text-start transition ${
                      requestedRole === 'staff'
                        ? 'border-[#176B3A] bg-[#EFF7ED] ring-1 ring-[#176B3A]'
                        : 'border-[#DCE4DC] bg-white hover:border-[#176B3A]'
                    }`}
                  >
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#174B2D]">
                      <UserCheck className="h-4 w-4 text-[#176B3A]" aria-hidden="true" />
                      <span>{ui.roleStaff}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#617266]">{ui.roleStaffDesc}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestedRole('admin')}
                    className={`cursor-pointer border p-3.5 text-start transition ${
                      requestedRole === 'admin'
                        ? 'border-[#174B2D] bg-[#EFF7ED] ring-1 ring-[#174B2D]'
                        : 'border-[#DCE4DC] bg-white hover:border-[#174B2D]'
                    }`}
                  >
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#174B2D]">
                      <ShieldCheck className="h-4 w-4 text-[#174B2D]" aria-hidden="true" />
                      <span>{ui.roleAdmin}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#617266]">{ui.roleAdminDesc}</p>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={ui.fullNamePh}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.department}
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder={ui.departmentPh}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@gam.dz"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.employeeCode}
                  </label>
                  <input
                    type="text"
                    value={employeeCode}
                    onChange={(e) => setEmployeeCode(e.target.value)}
                    placeholder={ui.employeeCodePh}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-[#718075]">
                    {ui.passwordHint}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-[#26392D]">
                    {ui.confirmPassword}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              {error && (
                <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="min-h-[46px] w-full bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10552D] disabled:opacity-60"
              >
                {loading ? ui.submitting : ui.submit}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  )
}
