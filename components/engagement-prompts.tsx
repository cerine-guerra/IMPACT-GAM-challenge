'use client'

import { useEffect, useState } from 'react'
import {
  Bell,
  CheckCircle2,
  Download,
  Share2,
  Smartphone,
  X,
} from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import type { Locale } from '@/lib/translations'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

type ActiveModal = 'none' | 'notifications' | 'pwa'

const NOTIF_DISMISS_KEY = 'impact-gam-notif-prompt-dismissed'
const PWA_DISMISS_KEY = 'impact-gam-pwa-prompt-dismissed'

const COPY: Record<
  Locale,
  {
    notifTag: string
    notifTitle: string
    notifBody: string
    notifBullets: string[]
    notifEnableBtn: string
    notifEnabling: string
    notifGrantedMsg: string
    notifDeniedMsg: string
    notifWelcomeTitle: string
    notifWelcomeBody: string
    laterBtn: string
    pwaTag: string
    pwaTitle: string
    pwaBody: string
    pwaInstallBtn: string
    pwaInstalling: string
    pwaInstalledMsg: string
    pwaIosHintTitle: string
    pwaIosStep1: string
    pwaIosStep2: string
    pwaGenericHintTitle: string
    pwaGenericStep1: string
    pwaGenericStep2: string
    gotItBtn: string
    closeLabel: string
  }
> = {
  fr: {
    notifTag: 'Alertes & Suivi en temps réel',
    notifTitle: 'Activer les notifications Impact GAM',
    notifBody:
      'Recevez instantanément les alertes importantes directement sur votre appareil :',
    notifBullets: [
      'Rappels d’échéance 10 jours avant l’expiration de vos contrats',
      'Validation des pièces justificatives et suivi des sinistres',
      'Réponses du service client sur vos réclamations et devis prêts',
    ],
    notifEnableBtn: 'Activer les notifications',
    notifEnabling: 'Activation...',
    notifGrantedMsg: 'Notifications activées avec succès.',
    notifDeniedMsg:
      'Autorisation refusée dans votre navigateur. Vous pourrez la réactiver dans les paramètres du site.',
    notifWelcomeTitle: 'Impact GAM — Notifications activées',
    notifWelcomeBody:
      'Vous recevrez désormais vos alertes de renouvellement, sinistres, devis et réclamations.',
    laterBtn: 'Plus tard',
    pwaTag: 'Application mobile · Accès rapide',
    pwaTitle: 'Installer Impact GAM sur votre écran d’accueil',
    pwaBody:
      'Ajoutez Impact GAM sur l’écran d’accueil de votre téléphone pour ouvrir votre espace client en un geste, en plein écran, comme une application native.',
    pwaInstallBtn: 'Installer l’application',
    pwaInstalling: 'Installation...',
    pwaInstalledMsg: 'Impact GAM a été ajouté à votre écran d’accueil.',
    pwaIosHintTitle: 'Installation rapide sur iPhone / iPad (Safari) :',
    pwaIosStep1: '1. Appuyez sur le bouton Partager en bas de votre écran.',
    pwaIosStep2: '2. Choisissez « Sur l’écran d’accueil » puis « Ajouter ».',
    pwaGenericHintTitle: 'Comment installer sur votre téléphone ou navigateur :',
    pwaGenericStep1:
      '1. Ouvrez le menu de votre navigateur (⋮) ou cliquez sur l’icône d’installation dans la barre d’adresse.',
    pwaGenericStep2:
      '2. Sélectionnez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    gotItBtn: 'J’ai compris',
    closeLabel: 'Fermer',
  },
  en: {
    notifTag: 'Real-Time Alerts & Updates',
    notifTitle: 'Turn on Impact GAM Notifications',
    notifBody:
      'Get notified right away on your device whenever something important happens:',
    notifBullets: [
      '10-day renewal reminders before your policies expire',
      'Claim status updates and supporting document approvals',
      'Customer care replies on complaints and ready quotes',
    ],
    notifEnableBtn: 'Enable notifications',
    notifEnabling: 'Enabling...',
    notifGrantedMsg: 'Notifications enabled successfully.',
    notifDeniedMsg:
      'Permission was blocked by your browser. You can re-enable it anytime in your browser site settings.',
    notifWelcomeTitle: 'Impact GAM — Notifications Enabled',
    notifWelcomeBody:
      'You will now receive alerts for policy renewals, claims, quotes, and support replies.',
    laterBtn: 'Later',
    pwaTag: 'Mobile App · Quick Access',
    pwaTitle: 'Install Impact GAM on Your Home Screen',
    pwaBody:
      'Add Impact GAM to your phone’s home screen to launch your customer portal in one tap, full-screen, just like a native app.',
    pwaInstallBtn: 'Install app',
    pwaInstalling: 'Installing...',
    pwaInstalledMsg: 'Impact GAM has been added to your home screen.',
    pwaIosHintTitle: 'Quick install on iPhone / iPad (Safari):',
    pwaIosStep1: '1. Tap the Share button at the bottom of your screen.',
    pwaIosStep2: '2. Tap "Add to Home Screen", then tap "Add".',
    pwaGenericHintTitle: 'How to install on your phone or browser:',
    pwaGenericStep1:
      '1. Open your browser menu (⋮) or click the Install icon in the address bar.',
    pwaGenericStep2:
      '2. Select "Install app" or "Add to Home Screen".',
    gotItBtn: 'Got it',
    closeLabel: 'Close',
  },
  ar: {
    notifTag: 'تنبيهات ومتابعة فورية',
    notifTitle: 'تفعيل إشعارات Impact GAM',
    notifBody:
      'احصل فوراً على أهم التنبيهات مباشرة على جهازك لمتابعة ملفاتك بسهولة:',
    notifBullets: [
      'تذكير قبل 10 أيام من انتهاء صلاحية عقود التأمين',
      'تحديثات الحوادث والمصادقة على الوثائق المرفقة',
      'ردود خدمة الزبائن على الشكاوى وجاهزية عروض الأسعار',
    ],
    notifEnableBtn: 'تفعيل الإشعارات',
    notifEnabling: 'جاري التفعيل...',
    notifGrantedMsg: 'تم تفعيل الإشعارات بنجاح.',
    notifDeniedMsg:
      'تم رفض الإذن في المتصفح. يمكنك إعادة تفعيله في أي وقت من إعدادات الموقع في متصفحك.',
    notifWelcomeTitle: 'Impact GAM — تم تفعيل الإشعارات',
    notifWelcomeBody:
      'ستتلقى الآن تنبيهات تجديد العقود، الحوادث، عروض الأسعار وردود الشكاوى.',
    laterBtn: 'لاحقاً',
    pwaTag: 'تطبيق الهاتف · وصول سريع',
    pwaTitle: 'تثبيت Impact GAM على الشاشة الرئيسية',
    pwaBody:
      'أضف Impact GAM إلى الشاشة الرئيسية لهاتفك لفتح فضاء الزبون بلمسة واحدة وبملء الشاشة مثل التطبيقات الأصلية.',
    pwaInstallBtn: 'تثبيت التطبيق',
    pwaInstalling: 'جاري التثبيت...',
    pwaInstalledMsg: 'تمت إضافة Impact GAM إلى شاشتك الرئيسية.',
    pwaIosHintTitle: 'التثبيت السريع على iPhone / iPad (سفاري):',
    pwaIosStep1: '1. اضغط على زر المشاركة (Share) أسفل الشاشة.',
    pwaIosStep2: '2. اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».',
    pwaGenericHintTitle: 'كيفية التثبيت على هاتفك أو متصفحك:',
    pwaGenericStep1:
      '1. افتح قائمة المتصفح (⋮) أو انقر على أيقونة التثبيت في شريط العنوان.',
    pwaGenericStep2:
      '2. اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
    gotItBtn: 'حسناً',
    closeLabel: 'إغلاق',
  },
}

export default function EngagementPrompts() {
  const { locale } = useLanguage()
  const c = COPY[locale]

  const [activeModal, setActiveModal] = useState<ActiveModal>('none')
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info'
    text: string
  } | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // Register lightweight PWA service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.error('Service worker registration error:', err)
      })
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean(
        (navigator as Navigator & { standalone?: boolean }).standalone
      )

    const ua = window.navigator.userAgent || ''
    const iosDetected = /iPad|iPhone|iPod/.test(ua)

    queueMicrotask(() => {
      setIsStandalone(standalone)
      setIsIos(iosDetected)
    })

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onAppInstalled = () => {
      setIsStandalone(true)
      setDeferredPrompt(null)
      window.localStorage.setItem(PWA_DISMISS_KEY, '1')
      setActiveModal('none')
    }

    const onOpenInstall = () => {
      setFeedback(null)
      setActiveModal('pwa')
    }

    const onOpenNotif = () => {
      setFeedback(null)
      setActiveModal('notifications')
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
    window.addEventListener('impact-gam:open-install-prompt', onOpenInstall)
    window.addEventListener('impact-gam:open-notif-prompt', onOpenNotif)

    // Schedule initial non-intrusive sequential pop-up after first paint
    const timer = window.setTimeout(() => {
      const notifSupported = 'Notification' in window
      const notifDefault =
        notifSupported && window.Notification.permission === 'default'
      const notifDismissed =
        window.localStorage.getItem(NOTIF_DISMISS_KEY) === '1'
      const pwaDismissed = window.localStorage.getItem(PWA_DISMISS_KEY) === '1'

      if (notifDefault && !notifDismissed) {
        setActiveModal('notifications')
      } else if (!standalone && !pwaDismissed) {
        setActiveModal('pwa')
      }
    }, 1200)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
      window.removeEventListener(
        'impact-gam:open-install-prompt',
        onOpenInstall
      )
      window.removeEventListener('impact-gam:open-notif-prompt', onOpenNotif)
    }
  }, [])

  function advanceAfterNotifications() {
    if (typeof window === 'undefined') {
      setActiveModal('none')
      return
    }
    const pwaDismissed = window.localStorage.getItem(PWA_DISMISS_KEY) === '1'
    if (!isStandalone && !pwaDismissed) {
      setFeedback(null)
      setActiveModal('pwa')
    } else {
      setActiveModal('none')
    }
  }

  async function handleEnableNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      advanceAfterNotifications()
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      const result = await window.Notification.requestPermission()
      window.localStorage.setItem(NOTIF_DISMISS_KEY, '1')

      if (result === 'granted') {
        setFeedback({ type: 'success', text: c.notifGrantedMsg })
        try {
          const reg = await navigator.serviceWorker?.getRegistration()
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(c.notifWelcomeTitle, {
              body: c.notifWelcomeBody,
              icon: '/icons/icon-192.png',
              badge: '/icons/icon-192.png',
              data: { url: '/dashboard' },
            })
          } else {
            new window.Notification(c.notifWelcomeTitle, {
              body: c.notifWelcomeBody,
              icon: '/icons/icon-192.png',
            })
          }
        } catch {
          // Ignore local preview notification failures
        }
        window.setTimeout(() => {
          advanceAfterNotifications()
        }, 900)
      } else {
        setFeedback({ type: 'info', text: c.notifDeniedMsg })
      }
    } finally {
      setBusy(false)
    }
  }

  function handleDismissNotifications() {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIF_DISMISS_KEY, '1')
    }
    advanceAfterNotifications()
  }

  async function handleInstallPwa() {
    if (!deferredPrompt) {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PWA_DISMISS_KEY, '1')
      }
      setActiveModal('none')
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      window.localStorage.setItem(PWA_DISMISS_KEY, '1')
      if (choice.outcome === 'accepted') {
        setFeedback({ type: 'success', text: c.pwaInstalledMsg })
        setDeferredPrompt(null)
        window.setTimeout(() => setActiveModal('none'), 900)
      } else {
        setActiveModal('none')
      }
    } finally {
      setBusy(false)
    }
  }

  function handleDismissPwa() {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PWA_DISMISS_KEY, '1')
    }
    setActiveModal('none')
  }

  if (activeModal === 'none') return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="engagement-modal-title"
    >
      <div className="w-full max-w-md border border-[#DCE4DC] bg-white shadow-2xl">
        <div className="h-1.5 bg-[#176B3A]" />

        {activeModal === 'notifications' ? (
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
                  <Bell className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D963F]">
                    {c.notifTag}
                  </p>
                  <h2
                    id="engagement-modal-title"
                    className="mt-0.5 text-lg font-bold text-[#174B2D]"
                  >
                    {c.notifTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissNotifications}
                aria-label={c.closeLabel}
                className="p-1 text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-[#59685E]">
              {c.notifBody}
            </p>

            <ul className="mt-3 space-y-2 border-t border-[#E5EBE5] pt-3 text-xs leading-5 text-[#26392D]">
              {c.notifBullets.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176B3A]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {feedback && (
              <div
                className={`mt-4 border px-3.5 py-2.5 text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={busy}
                onClick={handleEnableNotifications}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? c.notifEnabling : c.notifEnableBtn}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDismissNotifications}
                className="min-h-[44px] border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#59685E] transition hover:bg-[#F4F6F2]"
              >
                {c.laterBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#176B3A] text-white">
                  <Smartphone className="h-5 w-5 text-[#E7C85B]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D963F]">
                    {c.pwaTag}
                  </p>
                  <h2
                    id="engagement-modal-title"
                    className="mt-0.5 text-lg font-bold text-[#174B2D]"
                  >
                    {c.pwaTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissPwa}
                aria-label={c.closeLabel}
                className="p-1 text-[#718075] hover:text-[#174B2D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-[#59685E]">{c.pwaBody}</p>

            {!deferredPrompt && (
              <div className="mt-4 border-s-4 border-[#E7C85B] bg-[#FBF7E7] p-3.5 text-xs leading-5 text-[#4E4216]">
                <p className="flex items-center gap-1.5 font-bold text-[#174B2D]">
                  <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isIos ? c.pwaIosHintTitle : c.pwaGenericHintTitle}
                  </span>
                </p>
                <p className="mt-1.5">
                  {isIos ? c.pwaIosStep1 : c.pwaGenericStep1}
                </p>
                <p className="mt-1">
                  {isIos ? c.pwaIosStep2 : c.pwaGenericStep2}
                </p>
              </div>
            )}

            {feedback && (
              <div className="mt-4 border border-[#D5E6D5] bg-[#EFF7ED] px-3.5 py-2.5 text-xs font-medium text-[#176B3A]">
                {feedback.text}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {deferredPrompt ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleInstallPwa}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{busy ? c.pwaInstalling : c.pwaInstallBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDismissPwa}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{c.gotItBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDismissPwa}
                className="min-h-[44px] border border-[#D5DED6] bg-white px-4 py-2.5 text-sm font-semibold text-[#59685E] transition hover:bg-[#F4F6F2]"
              >
                {c.laterBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
