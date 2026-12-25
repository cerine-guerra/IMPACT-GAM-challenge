import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Impact GAM — Espace Client GAM Assurance',
    short_name: 'Impact GAM',
    description:
      'Espace client web intelligent de GAM Assurance : contrats, sinistres, pré-déclarations, pièces justificatives, devis, réclamations et assistance.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F4F6F2',
    theme_color: '#176B3A',
    lang: 'fr',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  }
}
