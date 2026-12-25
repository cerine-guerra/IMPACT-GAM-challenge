export type ExpectedDocumentItem = {
  key: string
  label: string
  description: string
  required: boolean
}

export type DocumentStatus =
  | 'missing'
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'

export const DOCUMENT_STATUS_META: Record<
  DocumentStatus,
  { label: string; badgeClass: string; description: string }
> = {
  missing: {
    label: 'À fournir',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    description: 'Pièce attendue — aucun fichier déposé.',
  },
  pending: {
    label: 'En attente',
    badgeClass: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    description: 'Fichier reçu, en attente de vérification par GAM.',
  },
  under_review: {
    label: 'En cours de vérification',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    description: 'Pièce en cours d’examen par un gestionnaire.',
  },
  approved: {
    label: 'Validé',
    badgeClass: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    description: 'Pièce conforme et validée.',
  },
  rejected: {
    label: 'Refusé — à remplacer',
    badgeClass: 'border-red-300 bg-red-100 text-red-800',
    description: 'Pièce non conforme ou illisible, merci de la déposer à nouveau.',
  },
}

/**
 * Configurable demo checklists per GAM contract type.
 * Clearly presented as prototype requirements until GAM confirms the official list.
 */
const EXPECTED_DOCUMENTS_BY_CONTRACT: Record<string, ExpectedDocumentItem[]> = {
  Automobile: [
    {
      key: 'constat_amiable',
      label: 'Constat amiable d’accident',
      description: 'Recto/verso signé par les parties concernées ou procès-verbal.',
      required: true,
    },
    {
      key: 'permis_conduire',
      label: 'Permis de conduire',
      description: 'Copie lisible recto/verso du conducteur au moment du sinistre.',
      required: true,
    },
    {
      key: 'carte_grise',
      label: 'Carte grise du véhicule',
      description: 'Certificat d’immatriculation correspondant au contrat.',
      required: true,
    },
    {
      key: 'photos_degats',
      label: 'Photos des dégâts (multi-angles)',
      description: 'Vues d’ensemble et gros plans des zones endommagées.',
      required: true,
    },
    {
      key: 'attestation_assurance',
      label: 'Attestation / police d’assurance',
      description: 'Copie du contrat ou attestation en cours de validité.',
      required: false,
    },
  ],
  Habitation: [
    {
      key: 'declaration_circonstances',
      label: 'Déclaration détaillée des circonstances',
      description: 'Description datée et signée du sinistre habitation.',
      required: true,
    },
    {
      key: 'photos_sinistre',
      label: 'Photos des dommages',
      description: 'Photographies des pièces ou biens endommagés.',
      required: true,
    },
    {
      key: 'justificatif_propriete',
      label: 'Acte de propriété ou bail',
      description: 'Justificatif d’occupation du logement assuré.',
      required: true,
    },
    {
      key: 'devis_reparation',
      label: 'Devis de réparation ou factures',
      description: 'Estimation initiale des travaux ou justificatifs d’achat.',
      required: false,
    },
  ],
  'Multirisque professionnelle': [
    {
      key: 'rapport_incident',
      label: 'Rapport circonstancié du sinistre',
      description: 'Description de l’incident et des biens professionnels impactés.',
      required: true,
    },
    {
      key: 'photos_locaux',
      label: 'Photos des locaux / équipements',
      description: 'Preuves visuelles des dommages constatés sur site.',
      required: true,
    },
    {
      key: 'registre_commerce',
      label: 'Copie du registre de commerce / justificatif pro',
      description: 'Document d’identification de l’activité assurée.',
      required: true,
    },
    {
      key: 'inventaire_pertes',
      label: 'État estimatif des pertes ou devis',
      description: 'Liste chiffrée préliminaire des réparations ou pertes.',
      required: false,
    },
  ],
  Voyage: [
    {
      key: 'passeport_billet',
      label: 'Passeport et titre de transport',
      description: 'Copie des pages d’identité et billets de voyage.',
      required: true,
    },
    {
      key: 'justificatif_evenement',
      label: 'Justificatif médical ou attestation transporteur',
      description: 'Certificat médical, rapport d’annulation ou de perte bagages.',
      required: true,
    },
    {
      key: 'factures_frais',
      label: 'Factures et reçus de frais engagés',
      description: 'Originaux scannés des dépenses liées au sinistre.',
      required: false,
    },
  ],
  'Responsabilité civile': [
    {
      key: 'declaration_rc',
      label: 'Déclaration des faits et coordonnées du tiers',
      description: 'Circonstances détaillées et identification du tiers lésé.',
      required: true,
    },
    {
      key: 'piece_identite',
      label: 'Pièce d’identité du souscripteur',
      description: 'Carte nationale d’identité biométrique ou passeport.',
      required: true,
    },
    {
      key: 'justificatifs_dommages',
      label: 'Photos ou justificatifs des dommages causés',
      description: 'Tout élément permettant d’évaluer le préjudice.',
      required: false,
    },
  ],
}

export function getExpectedDocumentsForContractType(
  contractType: string | null | undefined
): ExpectedDocumentItem[] {
  if (!contractType) return EXPECTED_DOCUMENTS_BY_CONTRACT.Automobile
  const exact = EXPECTED_DOCUMENTS_BY_CONTRACT[contractType.trim()]
  if (exact) return exact

  const lower = contractType.toLowerCase()
  if (lower.includes('auto')) return EXPECTED_DOCUMENTS_BY_CONTRACT.Automobile
  if (lower.includes('habit')) return EXPECTED_DOCUMENTS_BY_CONTRACT.Habitation
  if (lower.includes('voyage')) return EXPECTED_DOCUMENTS_BY_CONTRACT.Voyage
  if (lower.includes('pro')) {
    return EXPECTED_DOCUMENTS_BY_CONTRACT['Multirisque professionnelle']
  }
  return EXPECTED_DOCUMENTS_BY_CONTRACT['Responsabilité civile']
}

export function matchUploadedDocumentToExpected<
  T extends {
    document_id: string
    document_type: string
  },
>(expected: ExpectedDocumentItem, uploadedDocs: T[]): T | null {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()

  const targetLabel = norm(expected.label)
  const targetKey = norm(expected.key).replace(/_/g, ' ')

  return (
    uploadedDocs.find((doc) => {
      const docType = norm(doc.document_type)
      return (
        docType === targetLabel ||
        docType === norm(expected.key) ||
        docType.includes(targetKey) ||
        targetLabel.includes(docType)
      )
    }) || null
  )
}

export type GamAgency = {
  id: string
  name: string
  wilaya: string
  baladia: string
  address: string
  phone: string
  hours: string
  lat: number
  lng: number
  isClosed?: boolean
  fallbackAgencyName?: string
}

/**
 * 12 agencies matching the exact agency names in the 150-row GAM dataset.
 * Addresses, phone numbers and coordinates are clearly marked as demo placeholders until GAM provides official data.
 */
export const GAM_AGENCIES: GamAgency[] = [
  {
    id: 'alger-centre',
    name: 'Agence Alger Centre',
    wilaya: 'Alger',
    baladia: 'Alger Centre',
    address: 'Boulevard Didouche Mourad, Alger Centre (adresse démo)',
    phone: '+213 21 00 00 01',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.7753,
    lng: 3.0588,
  },
  {
    id: 'blida',
    name: 'Agence Blida',
    wilaya: 'Blida',
    baladia: 'Blida',
    address: 'Rue Critli Mokhtar, Centre-ville, Blida (adresse démo)',
    phone: '+213 25 00 00 02',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.4700,
    lng: 2.8277,
  },
  {
    id: 'boumerdes',
    name: 'Agence Boumerdès',
    wilaya: 'Boumerdès',
    baladia: 'Boumerdès',
    address: 'Cité Administrative, Boumerdès (adresse démo)',
    phone: '+213 24 00 00 03',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.7594,
    lng: 3.4772,
  },
  {
    id: 'chlef',
    name: 'Agence Chlef',
    wilaya: 'Chlef',
    baladia: 'Chlef',
    address: 'Avenue de l’Indépendance, Chlef (adresse démo)',
    phone: '+213 27 00 00 04',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.1653,
    lng: 1.3345,
  },
  {
    id: 'tizi-ouzou',
    name: 'Agence Tizi Ouzou',
    wilaya: 'Tizi Ouzou',
    baladia: 'Tizi Ouzou',
    address: 'Boulevard Stiti Ali, Nouvelle Ville, Tizi Ouzou (adresse démo)',
    phone: '+213 26 00 00 05',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.7169,
    lng: 4.0497,
  },
  {
    id: 'bejaia',
    name: 'Agence Béjaïa',
    wilaya: 'Béjaïa',
    baladia: 'Béjaïa',
    address: 'Boulevard de la Liberté, Béjaïa (adresse démo)',
    phone: '+213 34 00 00 06',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.7515,
    lng: 5.0557,
  },
  {
    id: 'setif',
    name: 'Agence Sétif',
    wilaya: 'Sétif',
    baladia: 'Sétif',
    address: 'Avenue du 1er Novembre, Sétif (adresse démo)',
    phone: '+213 36 00 00 07',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.1898,
    lng: 5.4108,
  },
  {
    id: 'constantine',
    name: 'Agence Constantine',
    wilaya: 'Constantine',
    baladia: 'Constantine',
    address: 'Rue Larbi Ben M’hidi, Constantine (adresse démo)',
    phone: '+213 31 00 00 08',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.3650,
    lng: 6.6147,
  },
  {
    id: 'annaba',
    name: 'Agence Annaba',
    wilaya: 'Annaba',
    baladia: 'Annaba',
    address: 'Cours de la Révolution, Annaba (adresse démo)',
    phone: '+213 38 00 00 09',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 36.9000,
    lng: 7.7667,
  },
  {
    id: 'batna',
    name: 'Agence Batna',
    wilaya: 'Batna',
    baladia: 'Batna',
    address: 'Allées Ben Boulaïd, Batna (adresse démo)',
    phone: '+213 33 00 00 10',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 35.5559,
    lng: 6.1741,
  },
  {
    id: 'oran',
    name: 'Agence Oran',
    wilaya: 'Oran',
    baladia: 'Oran',
    address: 'Boulevard de la Soummam, Oran (adresse démo)',
    phone: '+213 41 00 00 11',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 35.6971,
    lng: -0.6308,
  },
  {
    id: 'mostaganem',
    name: 'Agence Mostaganem',
    wilaya: 'Mostaganem',
    baladia: 'Mostaganem',
    address: 'Centre-ville, Mostaganem (adresse démo)',
    phone: '+213 45 00 00 12',
    hours: 'Dim–Jeu : 08h30 – 16h30',
    lat: 35.9311,
    lng: 0.0892,
  },
]

export const HOME_ASSISTANCE_OPTIONS = [
  {
    id: 'vitrerie',
    label: 'Assistance vitrerie',
    description: 'Bris de vitre extérieure, sécurisation provisoire et intervention rapide.',
    phone: '+213 21 00 10 10',
    availability: '7j/7 — 24h/24 (numéro démo à confirmer par GAM)',
  },
  {
    id: 'serrurerie',
    label: 'Assistance serrurerie',
    description: 'Porte claquée, perte ou vol de clés, ouverture et remplacement de cylindre.',
    phone: '+213 21 00 10 20',
    availability: '7j/7 — 24h/24 (numéro démo à confirmer par GAM)',
  },
  {
    id: 'electricite',
    label: 'Assistance électricité',
    description: 'Panne électrique d’urgence, court-circuit ou mise en sécurité du tableau.',
    phone: '+213 21 00 10 30',
    availability: '7j/7 — 24h/24 (numéro démo à confirmer par GAM)',
  },
  {
    id: 'plomberie',
    label: 'Assistance plomberie',
    description: 'Fuite d’eau importante, dégât des eaux ou canalisation rompue.',
    phone: '+213 21 00 10 40',
    availability: '7j/7 — 24h/24 (numéro démo à confirmer par GAM)',
  },
]

export const AUTOQUAL_INFO = {
  name: 'Garage AUTOQUAL — Partenaire GAM Assurance',
  summary:
    'Centre agréé spécialisé en réparation automobile, carrosserie, peinture et expertise sinistre en partenariat avec GAM Assurance.',
  phone: '+213 21 00 20 00',
  website: 'https://www.gam.dz',
  location: 'Zone Industrielle Oued Smar, Alger (localisation démo à confirmer par GAM)',
  lat: 36.7117,
  lng: 3.1753,
}

export const ROADSIDE_ASSISTANCE = {
  title: 'Assistance Routière (Automobile)',
  phone: '+213 21 00 30 00',
  secondaryPhone: '3000',
  note: 'Dépannage, remorquage et assistance 24h/24 en cas de panne ou d’accident (numéro démo à confirmer par GAM).',
}

export const EMERGENCY_NUMBERS = [
  { label: 'Protection Civile (Pompiers / Secours)', number: '14', tel: '14' },
  { label: 'Police Secours (Sûreté Nationale)', number: '1548', tel: '1548' },
  { label: 'Gendarmerie Nationale', number: '1055', tel: '1055' },
  { label: 'SAMU / Urgences Médicales', number: '115', tel: '115' },
]

export const GAM_FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'Quelles sont les étapes pour déclarer un sinistre ?',
    answer:
      '1) Effectuez immédiatement une pré-déclaration depuis votre Espace Client GAM (onglet Sinistres) avec la date, le lieu, un commentaire et vos pièces justificatives. 2) Vous disposez ensuite de 6 jours ouvrables pour vous présenter à votre agence GAM la plus proche afin d’effectuer la déclaration officielle.',
  },
  {
    id: 'faq-2',
    question: 'La pré-déclaration en ligne remplace-t-elle la déclaration officielle ?',
    answer:
      'Non. La pré-déclaration informe rapidement votre agence et vous permet de déposer vos pièces justificatives à l’avance, mais la déclaration officielle en agence GAM reste obligatoire dans un délai de 6 jours ouvrables.',
  },
  {
    id: 'faq-3',
    question: 'Quels sont les bons gestes juste après un accident automobile ?',
    answer:
      'Mettez les personnes en sécurité (gilet, triangle), appelez les secours (14 / 1548 / 1055) en cas de blessé, prenez des photos nettes sous plusieurs angles, remplissez soigneusement le constat amiable sans reconnaissance précipitée de responsabilité, puis utilisez votre Espace Client pour pré-déclarer ou appeler l’assistance routière.',
  },
  {
    id: 'faq-4',
    question: 'Comment renouveler mon contrat avant échéance ?',
    answer:
      'Votre tableau de bord affiche un compte à rebours et une alerte 10 jours avant expiration. Vous pouvez demander un nouveau devis si vous souhaitez modifier vos garanties, ou consulter votre agence pour reconduire votre contrat actuel.',
  },
  {
    id: 'faq-5',
    question: 'Comment ajouter un autre contrat GAM à mon compte ?',
    answer:
      'Depuis votre tableau de bord client, cliquez sur « Ajouter un autre contrat », saisissez le numéro de police et le nom du souscripteur tels qu’ils figurent sur le contrat. Après vérification sécurisée, le contrat apparaît immédiatement dans votre espace.',
  },
  {
    id: 'faq-6',
    question: 'Comment suivre ou relancer une réclamation existante ?',
    answer:
      'Rendez-vous dans « Mes réclamations » et choisissez « Réclamation existante » pour consulter vos tickets (#GAM-XXXXXX), répondre au service client et joindre ou télécharger des documents sans créer de doublon.',
  },
  {
    id: 'faq-7',
    question: 'Comment mes données personnelles sont-elles protégées ?',
    answer:
      'L’espace client applique le principe de confidentialité dès la conception, conformément aux dispositions des lois 18-07 et 25-11 : authentification sécurisée, cloisonnement strict des données par compte (RLS), pièces justificatives stockées en accès privé et consentement explicite tracé.',
  },
]

export type QuotePackOption = {
  packName: string
  annualPremiumDzd: number
  guarantees: string[]
  tradeOff: string
  recommendedFor: string
}

const PROTOTYPE_PACKS: Record<string, QuotePackOption[]> = {
  Automobile: [
    {
      packName: 'Pack Économique (RC)',
      annualPremiumDzd: 12500,
      guarantees: ['Responsabilité Civile obligatoire', 'Défense et Recours'],
      tradeOff: 'Ne couvre pas les dommages subis par votre propre véhicule ni le vol.',
      recommendedFor: 'Budget serré ou véhicule ancien.',
    },
    {
      packName: 'Pack RC + Bris de glace',
      annualPremiumDzd: 24500,
      guarantees: ['Responsabilité Civile', 'Défense & Recours', 'Bris de glace', 'Assistance dépannage de base'],
      tradeOff: 'Pas de couverture collision responsable ou tous risques.',
      recommendedFor: 'Usage urbain quotidien avec protection vitrage.',
    },
    {
      packName: 'Pack Collision',
      annualPremiumDzd: 45000,
      guarantees: ['Responsabilité Civile', 'Dommages Collision', 'Vol & Incendie', 'Bris de glace', 'Assistance routière'],
      tradeOff: 'Dommages couverts uniquement en cas de collision avec tiers identifié.',
      recommendedFor: 'Bon équilibre budget / protection pour véhicule récent.',
    },
    {
      packName: 'Pack Tous Risques',
      annualPremiumDzd: 85000,
      guarantees: ['Toutes garanties RC', 'Dommages tous accidents', 'Vol & Incendie', 'Bris de glace', 'Assistance 24/7 + AUTOQUAL'],
      tradeOff: 'Prime plus élevée ; franchise applicable selon conditions GAM.',
      recommendedFor: 'Protection maximale pour véhicule neuf ou de forte valeur.',
    },
  ],
  Habitation: [
    {
      packName: 'Pack Base Habitation',
      annualPremiumDzd: 8500,
      guarantees: ['Incendie & Explosion', 'Responsabilité Civile locative / propriétaire'],
      tradeOff: 'Hors dégâts des eaux et assistance domicile.',
      recommendedFor: 'Couverture essentielle au meilleur prix.',
    },
    {
      packName: 'Pack Confort Habitation',
      annualPremiumDzd: 18000,
      guarantees: ['Incendie', 'Dégâts des eaux', 'Bris de glaces', 'Assistance plomberie / serrurerie'],
      tradeOff: 'Plafond mobilier intermédiaire.',
      recommendedFor: 'Appartements et résidences principales.',
    },
    {
      packName: 'Pack Premium Habitation',
      annualPremiumDzd: 32000,
      guarantees: ['Multirisque complète', 'Vol mobilier', 'Catastrophes naturelles', 'Assistance 4 métiers 24/7'],
      tradeOff: 'Prime annuelle supérieure.',
      recommendedFor: 'Protection étendue du logement et des équipements.',
    },
  ],
  Voyage: [
    {
      packName: 'Pack Base Voyage',
      annualPremiumDzd: 8500,
      guarantees: ['Frais médicaux d’urgence à l’étranger', 'Rapatriement sanitaire'],
      tradeOff: 'Sans garantie annulation ni bagages.',
      recommendedFor: 'Séjours courts et visa Schengen.',
    },
    {
      packName: 'Pack Confort Voyage',
      annualPremiumDzd: 12500,
      guarantees: ['Frais médicaux étendus', 'Rapatriement', 'Retard / perte de bagages'],
      tradeOff: 'Plafond d’annulation limité.',
      recommendedFor: 'Voyages familiaux ou professionnels.',
    },
    {
      packName: 'Pack Premium Voyage',
      annualPremiumDzd: 24500,
      guarantees: ['Plafond médical élevé', 'Annulation voyage', 'Bagages', 'Assistance juridique à l’étranger'],
      tradeOff: 'Coût plus élevé pour un seul court séjour.',
      recommendedFor: 'Voyages fréquents ou longs séjours.',
    },
  ],
  'Responsabilité civile': [
    {
      packName: 'Pack Économique RC',
      annualPremiumDzd: 8500,
      guarantees: ['RC Chef de famille / vie privée', 'Défense pénale'],
      tradeOff: 'Plafond d’indemnisation standard.',
      recommendedFor: 'Protection civile du quotidien.',
    },
    {
      packName: 'Pack Confort RC',
      annualPremiumDzd: 18000,
      guarantees: ['RC étendue', 'Dommages matériels et corporels', 'Protection juridique'],
      tradeOff: 'Hors activité commerciale réglementée.',
      recommendedFor: 'Foyers et particuliers souhaitant des plafonds renforcés.',
    },
    {
      packName: 'Pack Premium RC',
      annualPremiumDzd: 32000,
      guarantees: ['RC haut plafond', 'Assistance juridique complète', 'Extension activités associatives'],
      tradeOff: 'Prime plus importante.',
      recommendedFor: 'Couverture maximale.',
    },
  ],
  'Multirisque professionnelle': [
    {
      packName: 'Pack Base Pro',
      annualPremiumDzd: 32000,
      guarantees: ['Incendie locaux pro', 'RC Exploitation'],
      tradeOff: 'Hors perte d’exploitation et bris de machines.',
      recommendedFor: 'Petits bureaux et commerces.',
    },
    {
      packName: 'Pack Confort Pro',
      annualPremiumDzd: 62000,
      guarantees: ['Locaux & stocks', 'Dégâts des eaux', 'Vol matériel', 'RC Exploitation'],
      tradeOff: 'Perte d’exploitation en option.',
      recommendedFor: 'PME et commerces en activité.',
    },
    {
      packName: 'Pack Premium Pro',
      annualPremiumDzd: 110000,
      guarantees: ['Multirisque intégrale', 'Bris de machines', 'Perte d’exploitation', 'Protection juridique pro'],
      tradeOff: 'Budget annuel supérieur.',
      recommendedFor: 'Entreprises avec équipements critiques.',
    },
  ],
}

export type RankedPackRecommendation = QuotePackOption & {
  rank: number
  fitsBudget: boolean
  priceGapDzd: number
  reason: string
}

export function recommendPacksForBudget(
  contractType: string,
  budgetDzd: number
): RankedPackRecommendation[] {
  const options = PROTOTYPE_PACKS[contractType] || PROTOTYPE_PACKS.Automobile

  const scored = options.map((opt) => {
    const fitsBudget = opt.annualPremiumDzd <= budgetDzd
    const diff = opt.annualPremiumDzd - budgetDzd
    // Prioritize highest coverage within budget, then closest upgrade above budget
    const score = fitsBudget
      ? 100000 + opt.annualPremiumDzd
      : 50000 - Math.abs(diff)
    return { opt, fitsBudget, diff, score }
  })

  scored.sort((a, b) => b.score - a.score)

  return scored.slice(0, 3).map((entry, idx) => ({
    ...entry.opt,
    rank: idx + 1,
    fitsBudget: entry.fitsBudget,
    priceGapDzd: entry.diff,
    reason: entry.fitsBudget
      ? idx === 0
        ? `Meilleur niveau de couverture dans votre budget de ${budgetDzd.toLocaleString('fr-FR')} DA (reste ${(budgetDzd - entry.opt.annualPremiumDzd).toLocaleString('fr-FR')} DA).`
        : `Alternative plus économique dans votre budget (${entry.opt.recommendedFor}).`
      : `Option supérieure hors budget de +${entry.diff.toLocaleString('fr-FR')} DA si vous souhaitez élargir vos garanties.`,
  }))
}

/**
 * Privacy-first PII redaction before any AI processing (Laws 18-07 & 25-11 alignment).
 */
export function redactPII(input: string): {
  redactedText: string
  redactionsCount: number
  detectedTypes: string[]
} {
  let text = input
  const detected: Set<string> = new Set()
  let count = 0

  const rules: { type: string; regex: RegExp; placeholder: string }[] = [
    {
      type: 'email',
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      placeholder: '[EMAIL_MASQUÉ]',
    },
    {
      type: 'policy_number',
      regex: /\bPOL-\d{4}-\d{6}\b/gi,
      placeholder: '[POLICE_MASQUÉE]',
    },
    {
      type: 'ticket_number',
      regex: /(?:#GAM-\d{6}|REC-\d{8}-[A-Z0-9]{8})/gi,
      placeholder: '[TICKET_MASQUÉ]',
    },
    {
      type: 'plate',
      regex: /\b\d{3,6}-\d{2,3}-\d{2,4}(?:-\d{2})?\b/g,
      placeholder: '[IMMATRICULATION_MASQUÉE]',
    },
    {
      type: 'phone',
      regex: /(?:\+213|0)(?:5|6|7|2|3|4)\d[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}/g,
      placeholder: '[TÉLÉPHONE_MASQUÉ]',
    },
  ]

  for (const rule of rules) {
    text = text.replace(rule.regex, () => {
      count += 1
      detected.add(rule.type)
      return rule.placeholder
    })
  }

  return {
    redactedText: text,
    redactionsCount: count,
    detectedTypes: Array.from(detected),
  }
}

export function answerGamAssistantQuestion(rawQuestion: string): {
  answer: string
  sources: string[]
  redactedPrompt: string
  redactionsCount: number
  detectedTypes: string[]
  escalationSuggested: boolean
} {
  const { redactedText, redactionsCount, detectedTypes } = redactPII(rawQuestion)
  const q = redactedText
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')

  const knowledgeRules: {
    keywords: string[]
    answer: string
    source: string
  }[] = [
    {
      keywords: ['sinistre', 'accident', 'pre-declaration', 'predeclaration', '6 jours', 'declarer'],
      answer:
        'Pour un sinistre : commencez par déposer une pré-déclaration dans votre espace (Menu → Mes sinistres → Nouvelle pré-déclaration) et joignez les pièces attendues (constat amiable, permis, carte grise, photos). Important : cette pré-déclaration ne remplace pas la déclaration officielle — vous disposez de 6 jours ouvrables pour vous rendre dans l’agence GAM la plus proche.',
      source: 'Procédure GAM V1 — Pré-déclaration et suivi sinistre',
    },
    {
      keywords: ['piece', 'document', 'justificatif', 'constat', 'carte grise', 'permis', 'photo'],
      answer:
        'Les pièces justificatives (format PDF, JPG, PNG ou WEBP, 10 Mo max) peuvent être déposées dès la pré-déclaration ou ajoutées ensuite depuis « Mes sinistres ». Chaque pièce attendue affiche son statut (À fournir, En attente, En cours de vérification, Validé ou Refusé). Note : la liste actuelle est un référentiel prototype en attente de validation définitive par GAM.',
      source: 'Module Pièces justificatives — Espace Client GAM',
    },
    {
      keywords: ['renouvel', 'expir', 'echeance', '10 jours'],
      answer:
        'Votre tableau de bord calcule automatiquement le compte à rebours avant échéance et affiche une alerte dès 10 jours avant expiration. Pour modifier vos garanties, utilisez l’onglet « Devis » ; pour reconduire le même contrat, consultez votre agence de souscription dans « Agences & Assistance ».',
      source: 'Procédure GAM V1 — Renouvellement de contrat',
    },
    {
      keywords: ['devis', 'budget', 'pack', 'tarif', 'prix', 'prime', 'formule'],
      answer:
        'Rendez-vous dans l’onglet « Devis » : indiquez le type d’assurance souhaité et votre budget en DZD. Le moteur transparent classe les 3 formules les plus adaptées avec les garanties, compromis et écart de prix. Les tarifs affichés sont indicatifs (prototype) jusqu’à intégration du barème officiel GAM.',
      source: 'Studio Devis — Recommandation budgétaire GAM',
    },
    {
      keywords: ['reclamation', 'ticket', 'plainte', 'service client', 'call center'],
      answer:
        'Dans « Mes réclamations », choisissez « Nouvelle réclamation » pour ouvrir un ticket (#GAM-XXXXXX) ou « Réclamation existante » pour poursuivre un échange déjà ouvert et partager des documents avec le service client GAM.',
      source: 'Procédure GAM V1 — Ticketing & Réclamations',
    },
    {
      keywords: ['agence', 'proche', 'assistance', 'depannage', 'autoqual', 'plomberie', 'serrurerie', 'vitrerie', 'electricite', 'urgence'],
      answer:
        'La section « Agences & Assistance » regroupe la recherche d’agence par wilaya ou géolocalisation, l’assistance routière en 1 clic, les coordonnées du garage partenaire AUTOQUAL, l’assistance domiciliaire (vitrerie, serrurerie, électricité, plomberie) ainsi que les numéros d’urgence (14, 1548, 1055, 115).',
      source: 'Guide GAM V1 — Agences, Assistance & Numéros Utiles',
    },
    {
      keywords: ['vidange', 'carnet', 'vehicule', 'pneu', 'filtre', 'controle technique', 'entretien'],
      answer:
        'Si vous disposez d’un contrat Automobile, l’onglet « Carnet véhicule » suit votre vidange (date, kilométrage, intervalle), vos pneus, votre filtre à air et votre contrôle technique avec alerte 15 jours avant expiration.',
      source: 'Guide GAM V1 — Carnet d’entretien véhicule',
    },
    {
      keywords: ['ia', 'intelligence', 'cnn', 'vision', 'dommage', 'photo', 'estimation'],
      answer:
        'Rôle de l’IA dans Impact GAM : 1) Aujourd’hui, cet Assistant GAM répond sur la base documentaire GAM avec masquage automatique des données personnelles (conformité lois 18-07 et 25-11). 2) Feuille de route proposée à GAM : un modèle de vision par ordinateur (CNN) analysant les photos multi-angles d’un véhicule sinistré pour pré-évaluer la gravité et prioriser le dossier — toujours sous validation humaine d’un expert GAM.',
      source: 'Architecture IA Impact GAM — Passerelle privée & Feuille de route CNN',
    },
    {
      keywords: ['donnee', 'loi', '18-07', '25-11', 'confidentialite', 'securite', 'rgpd', 'vie privee'],
      answer:
        'Impact GAM applique un cloisonnement strict par compte (Row Level Security), un lien exclusif par numéro de police, un stockage privé à URL signées temporaires pour vos pièces, et le masquage automatique des identifiants avant tout traitement IA, dans l’esprit des lois algériennes 18-07 et 25-11.',
      source: 'Politique de sécurité & confidentialité Impact GAM',
    },
  ]

  const matched = knowledgeRules.filter((rule) =>
    rule.keywords.some((kw) => q.includes(kw))
  )

  if (matched.length === 0) {
    return {
      answer:
        'Je ne dispose pas d’une réponse officielle validée dans la documentation GAM pour cette question spécifique. Je ne peux pas inventer de tarif, de garantie contractuelle ni décider de la prise en charge d’un sinistre. Je vous invite à ouvrir un ticket dans « Mes réclamations » ou à contacter votre agence GAM.',
      sources: ['Règle de prudence — Escalade vers un conseiller GAM'],
      redactedPrompt: redactedText,
      redactionsCount,
      detectedTypes,
      escalationSuggested: true,
    }
  }

  return {
    answer: matched.map((m) => m.answer).join('\n\n'),
    sources: matched.map((m) => m.source),
    redactedPrompt: redactedText,
    redactionsCount,
    detectedTypes,
    escalationSuggested: false,
  }
}
