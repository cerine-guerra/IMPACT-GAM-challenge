'use client'

import { useMemo, useState } from 'react'
import { ExternalLink, MapPin, Navigation, Phone } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import {
  getAutoqualInfo,
  getEmergencyNumbers,
  getGamAgencies,
  getGamFaqItems,
  getHomeAssistanceOptions,
  getRoadsideAssistance,
  type GamAgency,
} from '@/lib/gam-data'
import type { Locale } from '@/lib/translations'

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const COPY: Record<
  Locale,
  {
    geoUnavailable: string
    geoSearching: string
    geoSorted: string
    geoDenied: string
    networkTag: string
    nearestTitle: string
    nearestSub: string
    demoDisclaimer: string
    filterWilaya: string
    allWilayas: (n: number) => string
    searchLabel: string
    searchPlaceholder: string
    kmUnit: string
    directions: string
    autoTag: string
    callRoadside: (phone: string) => string
    partnerTag: string
    locationLabel: string
    callAutoqual: (phone: string) => string
    mapLocation: string
    website: string
    homeTag: string
    homeTitle: string
    homeSub: string
    callDirect: (phone: string) => string
    emergencyTag: string
    emergencyTitle: string
    faqTag: string
    faqTitle: string
  }
> = {
  fr: {
    geoUnavailable: 'Géolocalisation indisponible sur ce navigateur.',
    geoSearching: 'Recherche de votre position...',
    geoSorted: 'Agences triées de la plus proche à la plus éloignée.',
    geoDenied:
      'Accès GPS refusé ou indisponible. Utilisez la recherche par wilaya / commune.',
    networkTag: 'Réseau GAM Assurance',
    nearestTitle: 'Agence la plus proche',
    nearestSub: 'Recherchez par wilaya / commune ou activez la géolocalisation.',
    demoDisclaimer:
      'Les 12 agences correspondent aux agences du fichier GAM fourni. Les adresses, coordonnées GPS et numéros de téléphone sont des données de démonstration en attente de l’annuaire officiel GAM.',
    filterWilaya: 'Filtrer par wilaya',
    allWilayas: (n) => `Toutes les wilayas (${n})`,
    searchLabel: 'Rechercher par commune ou nom d’agence',
    searchPlaceholder: 'Ex. Blida, Alger Centre, Oran...',
    kmUnit: 'km',
    directions: 'Itinéraire',
    autoTag: 'Automobile · 1 clic',
    callRoadside: (phone) => `Appeler le dépannage (${phone})`,
    partnerTag: 'Partenaire agréé',
    locationLabel: 'Localisation',
    callAutoqual: (phone) => `Appeler AUTOQUAL (${phone})`,
    mapLocation: 'Localisation',
    website: 'Site web',
    homeTag: 'Habitation · Sélection rapide',
    homeTitle: 'Assistance domiciliaire',
    homeSub:
      'Sélectionnez le type d’assistance dont vous avez besoin pour afficher le numéro direct du service concerné :',
    callDirect: (phone) => `Appeler directement : ${phone}`,
    emergencyTag: 'Numéros d’urgence Algérie',
    emergencyTitle: 'Numéros utiles',
    faqTag: 'Questions fréquentes & bons gestes',
    faqTitle: 'FAQ GAM Assurance',
  },
  en: {
    geoUnavailable: 'Geolocation is not available in this browser.',
    geoSearching: 'Locating your position...',
    geoSorted: 'Agencies sorted from nearest to farthest.',
    geoDenied:
      'GPS access denied or unavailable. Please search by wilaya or municipality.',
    networkTag: 'GAM Assurance Network',
    nearestTitle: 'Nearest agency',
    nearestSub: 'Search by wilaya / municipality or enable geolocation.',
    demoDisclaimer:
      'These 12 agencies match the agencies from the provided GAM dataset. Addresses, GPS coordinates, and phone numbers are demonstration data pending the official GAM directory.',
    filterWilaya: 'Filter by wilaya',
    allWilayas: (n) => `All wilayas (${n})`,
    searchLabel: 'Search by municipality or agency name',
    searchPlaceholder: 'E.g. Blida, Algiers Center, Oran...',
    kmUnit: 'km',
    directions: 'Directions',
    autoTag: 'Auto · 1-click',
    callRoadside: (phone) => `Call roadside towing (${phone})`,
    partnerTag: 'Approved partner',
    locationLabel: 'Location',
    callAutoqual: (phone) => `Call AUTOQUAL (${phone})`,
    mapLocation: 'View on map',
    website: 'Website',
    homeTag: 'Home · Quick select',
    homeTitle: 'Home assistance',
    homeSub:
      'Select the type of assistance you need to display the direct service hotline:',
    callDirect: (phone) => `Call directly: ${phone}`,
    emergencyTag: 'Algeria emergency hotlines',
    emergencyTitle: 'Useful numbers',
    faqTag: 'Frequently asked questions & best practices',
    faqTitle: 'GAM Assurance FAQ',
  },
  ar: {
    geoUnavailable: 'تحديد الموقع الجغرافي غير متاح في هذا المتصفح.',
    geoSearching: 'جاري تحديد موقعك...',
    geoSorted: 'تم ترتيب الوكالات من الأقرب إلى الأبعد.',
    geoDenied:
      'تم رفض الوصول إلى GPS أو أنه غير متاح. يرجى البحث حسب الولاية أو البلدية.',
    networkTag: 'شبكة وكالات GAM للتأمين',
    nearestTitle: 'أقرب وكالة إليك',
    nearestSub: 'ابحث حسب الولاية أو البلدية أو فعّل تحديد الموقع الجغرافي.',
    demoDisclaimer:
      'تطابق هذه الوكالات الـ 12 الوكالات الواردة في ملف GAM المقدّم. العناوين وإحداثيات GPS وأرقام الهاتف هي بيانات تجريبية في انتظار الدليل الرسمي لـ GAM.',
    filterWilaya: 'تصفية حسب الولاية',
    allWilayas: (n) => `جميع الولايات (${n})`,
    searchLabel: 'ابحث حسب البلدية أو اسم الوكالة',
    searchPlaceholder: 'مثال: البليدة، الجزائر الوسطى، وهران...',
    kmUnit: 'كم',
    directions: 'الاتجاهات',
    autoTag: 'السيارات · بنقرة واحدة',
    callRoadside: (phone) => `الاتصال بالنجدة والجرّ (${phone})`,
    partnerTag: 'شريك معتمد',
    locationLabel: 'الموقع',
    callAutoqual: (phone) => `الاتصال بـ AUTOQUAL (${phone})`,
    mapLocation: 'الموقع على الخريطة',
    website: 'الموقع الإلكتروني',
    homeTag: 'السكن · اختيار سريع',
    homeTitle: 'المساعدة المنزلية',
    homeSub: 'اختر نوع المساعدة المطلوبة لعرض الرقم المباشر للمصلحة المعنية:',
    callDirect: (phone) => `اتصال مباشر: ${phone}`,
    emergencyTag: 'أرقام الطوارئ في الجزائر',
    emergencyTitle: 'أرقام مفيدة',
    faqTag: 'الأسئلة الشائعة والإرشادات العملية',
    faqTitle: 'الأسئلة الشائعة لـ GAM للتأمين',
  },
}

export default function AgenciesClient({
  initialAgencyFilter,
}: {
  initialAgencyFilter?: string
}) {
  const { t, locale } = useLanguage()
  const c = COPY[locale]

  const agencies = useMemo(() => getGamAgencies(locale), [locale])
  const homeAssistanceOptions = useMemo(
    () => getHomeAssistanceOptions(locale),
    [locale]
  )
  const autoqualInfo = useMemo(() => getAutoqualInfo(locale), [locale])
  const roadsideAssistance = useMemo(
    () => getRoadsideAssistance(locale),
    [locale]
  )
  const emergencyNumbers = useMemo(() => getEmergencyNumbers(locale), [locale])
  const faqItems = useMemo(() => getGamFaqItems(locale), [locale])

  const [wilayaFilter, setWilayaFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState(initialAgencyFilter || '')
  const [userCoords, setUserCoords] = useState<{
    lat: number
    lng: number
  } | null>(null)
  const [geoState, setGeoState] = useState<
    '' | 'unavailable' | 'searching' | 'sorted' | 'denied'
  >('')
  const [selectedHomeService, setSelectedHomeService] = useState<string | null>(
    null
  )

  const wilayas = useMemo(
    () => Array.from(new Set(agencies.map((a) => a.wilaya))).sort(),
    [agencies]
  )

  const filteredAgencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list: (GamAgency & { distanceKm?: number })[] = agencies
      .filter((agency) => {
        if (wilayaFilter && agency.wilaya !== wilayaFilter) return false
        if (!q) return true
        return (
          agency.name.toLowerCase().includes(q) ||
          agency.wilaya.toLowerCase().includes(q) ||
          agency.baladia.toLowerCase().includes(q)
        )
      })
      .map((agency) => ({
        ...agency,
        distanceKm: userCoords
          ? haversineKm(userCoords.lat, userCoords.lng, agency.lat, agency.lng)
          : undefined,
      }))

    if (userCoords) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999))
    }

    return list
  }, [agencies, wilayaFilter, searchQuery, userCoords])

  function locateNearest() {
    if (!('geolocation' in navigator)) {
      setGeoState('unavailable')
      return
    }
    setGeoState('searching')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setWilayaFilter('')
        setSearchQuery('')
        setGeoState('sorted')
      },
      () => {
        setGeoState('denied')
      },
      { timeout: 8000 }
    )
  }

  const geoMessage =
    geoState === 'unavailable'
      ? c.geoUnavailable
      : geoState === 'searching'
        ? c.geoSearching
        : geoState === 'sorted'
          ? c.geoSorted
          : geoState === 'denied'
            ? c.geoDenied
            : ''

  const activeHomeOption = homeAssistanceOptions.find(
    (opt) => opt.id === selectedHomeService
  )

  return (
    <div className="space-y-12">
      {/* 1. Nearest Agency Finder */}
      <section className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              {c.networkTag}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
              {c.nearestTitle}
            </h2>
            <p className="mt-1 text-sm text-[#718075]">{c.nearestSub}</p>
          </div>

          <button
            type="button"
            onClick={locateNearest}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            <span>{t('agencies.locateBtn')}</span>
          </button>
        </div>

        <div className="mt-4 border-s-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-2.5 text-xs text-[#65551D]">
          {c.demoDisclaimer}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#59685E]">
              {c.filterWilaya}
            </label>
            <select
              value={wilayaFilter}
              onChange={(e) => setWilayaFilter(e.target.value)}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
            >
              <option value="">{c.allWilayas(wilayas.length)}</option>
              {wilayas.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#59685E]">
              {c.searchLabel}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={c.searchPlaceholder}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>

        {geoMessage && (
          <p className="mt-3 text-xs font-semibold text-[#176B3A]">
            {geoMessage}
          </p>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgencies.map((agency) => (
            <article
              key={agency.id}
              className="border border-[#DCE4DC] bg-[#FAFBF9] p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-[#174B2D]">{agency.name}</h3>
                {agency.distanceKm !== undefined && (
                  <span className="bg-[#EFF7ED] px-2 py-0.5 text-xs font-semibold text-[#176B3A]">
                    {agency.distanceKm.toFixed(1)} {c.kmUnit}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-semibold text-[#6D963F]">
                {agency.wilaya} · {agency.baladia}
              </p>
              <p className="mt-2 text-xs leading-5 text-[#59685E]">
                {agency.address}
              </p>
              <p className="mt-1 text-xs text-[#718075]">{agency.hours}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5EBE5] pt-3">
                <a
                  href={`tel:${agency.phone.replace(/\s+/g, '')}`}
                  dir="ltr"
                  className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#176B3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174B2D]"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{agency.phone}</span>
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${agency.lat},${agency.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#176B3A] bg-white px-3 py-1.5 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{c.directions}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Assistance Routière, AUTOQUAL & Assistance Domiciliaire */}
      <section id="assistance" className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {c.autoTag}
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              {roadsideAssistance.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {roadsideAssistance.note}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`tel:${roadsideAssistance.phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{c.callRoadside(roadsideAssistance.phone)}</span>
              </a>
            </div>
          </div>

          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              {c.partnerTag}
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              {autoqualInfo.name}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#59685E]">
              {autoqualInfo.summary}
            </p>
            <p className="mt-3 text-xs text-[#718075]">
              <strong>{c.locationLabel}:</strong> {autoqualInfo.location}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`tel:${autoqualInfo.phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.callAutoqual(autoqualInfo.phone)}</span>
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${autoqualInfo.lat},${autoqualInfo.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[#176B3A] px-4 py-2.5 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
              >
                <span>{c.mapLocation}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={autoqualInfo.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[#D5DED6] px-4 py-2.5 text-xs font-semibold text-[#26392D] hover:bg-[#F4F6F2]"
              >
                <span>{c.website}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Home Assistance */}
        <div className="border border-[#DCE4DC] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            {c.homeTag}
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            {c.homeTitle}
          </h2>
          <p className="mt-2 text-sm text-[#718075]">{c.homeSub}</p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {homeAssistanceOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedHomeService(option.id)}
                className={`border px-4 py-3.5 text-start text-sm font-semibold transition ${
                  selectedHomeService === option.id
                    ? 'border-[#176B3A] bg-[#176B3A] text-white'
                    : 'border-[#DCE4DC] bg-[#F8FAF7] text-[#174B2D] hover:border-[#176B3A]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {activeHomeOption && (
            <div className="mt-5 border-s-4 border-[#176B3A] bg-[#EFF7ED] p-4">
              <h3 className="font-bold text-[#174B2D]">
                {activeHomeOption.label}
              </h3>
              <p className="mt-1 text-xs leading-5 text-[#435449]">
                {activeHomeOption.description}
              </p>
              <p className="mt-2 text-xs text-[#718075]">
                {activeHomeOption.availability}
              </p>
              <a
                href={`tel:${activeHomeOption.phone.replace(/\s+/g, '')}`}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 bg-[#176B3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#174B2D]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.callDirect(activeHomeOption.phone)}</span>
              </a>
            </div>
          )}
        </div>
      </section>

      {/* 3. Emergency Numbers & FAQ */}
      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="border border-[#DCE4DC] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            {c.emergencyTag}
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            {c.emergencyTitle}
          </h2>
          <div className="mt-5 space-y-3">
            {emergencyNumbers.map((item) => (
              <div
                key={item.number}
                className="flex items-center justify-between gap-3 border border-[#E5EBE5] bg-[#FAFBF9] p-4"
              >
                <span className="text-sm font-medium text-[#26392D]">
                  {item.label}
                </span>
                <a
                  href={`tel:${item.tel}`}
                  dir="ltr"
                  className="shrink-0 bg-[#176B3A] px-3.5 py-2 text-sm font-black text-white hover:bg-[#174B2D]"
                >
                  {item.number}
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-[#DCE4DC] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            {c.faqTag}
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            {c.faqTitle}
          </h2>
          <div className="mt-5 divide-y divide-[#E5EBE5]">
            {faqItems.map((faq) => (
              <details key={faq.id} className="group py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#174B2D]">
                  <span>{faq.question}</span>
                  <span className="text-[#176B3A] transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-xs leading-6 text-[#59685E]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
