'use client'

import { useMemo, useState } from 'react'
import { ExternalLink, MapPin, Navigation, Phone } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import {
  AUTOQUAL_INFO,
  EMERGENCY_NUMBERS,
  GAM_AGENCIES,
  GAM_FAQ_ITEMS,
  HOME_ASSISTANCE_OPTIONS,
  ROADSIDE_ASSISTANCE,
  type GamAgency,
} from '@/lib/gam-data'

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

export default function AgenciesClient({
  initialAgencyFilter,
}: {
  initialAgencyFilter?: string
}) {
  const { t } = useLanguage()
  const [wilayaFilter, setWilayaFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState(initialAgencyFilter || '')
  const [userCoords, setUserCoords] = useState<{
    lat: number
    lng: number
  } | null>(null)
  const [geoStatus, setGeoStatus] = useState('')
  const [selectedHomeService, setSelectedHomeService] = useState<string | null>(
    null
  )

  const wilayas = useMemo(
    () => Array.from(new Set(GAM_AGENCIES.map((a) => a.wilaya))).sort(),
    []
  )

  const filteredAgencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list: (GamAgency & { distanceKm?: number })[] = GAM_AGENCIES.filter(
      (agency) => {
        if (wilayaFilter && agency.wilaya !== wilayaFilter) return false
        if (!q) return true
        return (
          agency.name.toLowerCase().includes(q) ||
          agency.wilaya.toLowerCase().includes(q) ||
          agency.baladia.toLowerCase().includes(q)
        )
      }
    ).map((agency) => ({
      ...agency,
      distanceKm: userCoords
        ? haversineKm(userCoords.lat, userCoords.lng, agency.lat, agency.lng)
        : undefined,
    }))

    if (userCoords) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999))
    }

    return list
  }, [wilayaFilter, searchQuery, userCoords])

  function locateNearest() {
    if (!('geolocation' in navigator)) {
      setGeoStatus('Géolocalisation indisponible sur ce navigateur.')
      return
    }
    setGeoStatus('Recherche de votre position...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setWilayaFilter('')
        setSearchQuery('')
        setGeoStatus('Agences triées de la plus proche à la plus éloignée.')
      },
      () => {
        setGeoStatus(
          'Accès GPS refusé ou indisponible. Utilisez la recherche par wilaya / commune.'
        )
      },
      { timeout: 8000 }
    )
  }

  const activeHomeOption = HOME_ASSISTANCE_OPTIONS.find(
    (opt) => opt.id === selectedHomeService
  )

  return (
    <div className="space-y-12">
      {/* 1. Nearest Agency Finder */}
      <section className="border border-[#DCE4DC] bg-white p-6 shadow-[0_5px_20px_rgba(23,75,45,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EBE5] pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              Réseau GAM Assurance
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#174B2D]">
              Agence la plus proche
            </h2>
            <p className="mt-1 text-sm text-[#718075]">
              Recherchez par wilaya / commune ou activez la géolocalisation.
            </p>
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

        <div className="mt-4 border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-2.5 text-xs text-[#65551D]">
          Les 12 agences correspondent aux agences du fichier GAM fourni. Les
          adresses, coordonnées GPS et numéros de téléphone sont des données de
          démonstration en attente de l’annuaire officiel GAM.
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#59685E]">
              Filtrer par wilaya
            </label>
            <select
              value={wilayaFilter}
              onChange={(e) => setWilayaFilter(e.target.value)}
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
            >
              <option value="">Toutes les wilayas ({wilayas.length})</option>
              {wilayas.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#59685E]">
              Rechercher par commune ou nom d’agence
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ex. Blida, Alger Centre, Oran..."
              className="mt-1.5 w-full border border-[#D5DED6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#176B3A]"
            />
          </div>
        </div>

        {geoStatus && (
          <p className="mt-3 text-xs font-semibold text-[#176B3A]">
            {geoStatus}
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
                    {agency.distanceKm.toFixed(1)} km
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
                  <span>Itinéraire</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Assistance Routière, AUTOQUAL & Assistance Domiciliaire */}
      <section id="assistance" className="grid gap-6 lg:grid-cols-2">
        {/* Roadside + AUTOQUAL */}
        <div className="space-y-6">
          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Automobile · 1 clic
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              {ROADSIDE_ASSISTANCE.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#718075]">
              {ROADSIDE_ASSISTANCE.note}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`tel:${ROADSIDE_ASSISTANCE.phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174B2D]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Appeler le dépannage ({ROADSIDE_ASSISTANCE.phone})</span>
              </a>
            </div>
          </div>

          <div className="border border-[#DCE4DC] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
              Partenaire agréé
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
              {AUTOQUAL_INFO.name}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#59685E]">
              {AUTOQUAL_INFO.summary}
            </p>
            <p className="mt-3 text-xs text-[#718075]">
              <strong>Localisation :</strong> {AUTOQUAL_INFO.location}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`tel:${AUTOQUAL_INFO.phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174B2D]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Appeler AUTOQUAL ({AUTOQUAL_INFO.phone})</span>
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${AUTOQUAL_INFO.lat},${AUTOQUAL_INFO.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#176B3A] px-4 py-2.5 text-xs font-semibold text-[#176B3A] hover:bg-[#EFF7ED]"
              >
                Localisation ↗
              </a>
              <a
                href={AUTOQUAL_INFO.website}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#D5DED6] px-4 py-2.5 text-xs font-semibold text-[#26392D] hover:bg-[#F4F6F2]"
              >
                Site web ↗
              </a>
            </div>
          </div>
        </div>

        {/* Home Assistance (GAM V1 p.6-7) */}
        <div className="border border-[#DCE4DC] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6D963F]">
            Habitation · Sélection rapide
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            Assistance domiciliaire
          </h2>
          <p className="mt-2 text-sm text-[#718075]">
            Sélectionnez le type d’assistance dont vous avez besoin pour
            afficher le numéro direct du service concerné :
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HOME_ASSISTANCE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedHomeService(option.id)}
                className={`border px-4 py-3.5 text-left text-sm font-semibold transition ${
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
            <div className="mt-5 border-l-4 border-[#176B3A] bg-[#EFF7ED] p-4">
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
                <span>Appeler directement : {activeHomeOption.phone}</span>
              </a>
            </div>
          )}
        </div>
      </section>

      {/* 3. Emergency Numbers & FAQ (Onglet UTILE) */}
      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="border border-[#DCE4DC] bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            Numéros d’urgence Algérie
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            Numéros utiles
          </h2>
          <div className="mt-5 space-y-3">
            {EMERGENCY_NUMBERS.map((item) => (
              <div
                key={item.number}
                className="flex items-center justify-between gap-3 border border-[#E5EBE5] bg-[#FAFBF9] p-4"
              >
                <span className="text-sm font-medium text-[#26392D]">
                  {item.label}
                </span>
                <a
                  href={`tel:${item.tel}`}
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
            Questions fréquentes & bons gestes
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
            FAQ GAM Assurance
          </h2>
          <div className="mt-5 divide-y divide-[#E5EBE5]">
            {GAM_FAQ_ITEMS.map((faq) => (
              <details key={faq.id} className="group py-3.5">
                <summary className="cursor-pointer list-none text-sm font-semibold text-[#174B2D] flex items-center justify-between gap-3">
                  <span>{faq.question}</span>
                  <span className="text-[#176B3A] group-open:rotate-45 transition">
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
