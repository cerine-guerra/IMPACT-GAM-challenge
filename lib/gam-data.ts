import type { Locale } from './translations'

export type ExpectedDocumentItem = {
  key: string
  aliases: string[]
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

type LocalizedText = { fr: string; en: string; ar: string }

function pick(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.fr
}

const STATUS_META_I18N: Record<
  DocumentStatus,
  { label: LocalizedText; badgeClass: string; description: LocalizedText }
> = {
  missing: {
    label: { fr: 'À fournir', en: 'Required', ar: 'مطلوب' },
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    description: {
      fr: 'Pièce attendue — aucun fichier déposé.',
      en: 'Expected document — no file uploaded yet.',
      ar: 'وثيقة مطلوبة — لم يتم إيداع أي ملف بعد.',
    },
  },
  pending: {
    label: { fr: 'En attente', en: 'Pending', ar: 'قيد الانتظار' },
    badgeClass: 'border-[#E8DCA8] bg-[#FBF7E8] text-[#80691C]',
    description: {
      fr: 'Fichier reçu, en attente de vérification par GAM.',
      en: 'File received, awaiting verification by GAM.',
      ar: 'تم استلام الملف، في انتظار المراجعة من طرف GAM.',
    },
  },
  under_review: {
    label: {
      fr: 'En cours de vérification',
      en: 'Under Review',
      ar: 'قيد المراجعة',
    },
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    description: {
      fr: 'Pièce en cours d’examen par un gestionnaire.',
      en: 'Document currently being reviewed by a claims officer.',
      ar: 'الوثيقة قيد الفحص حالياً من طرف المكلف بالملف.',
    },
  },
  approved: {
    label: { fr: 'Validé', en: 'Approved', ar: 'مقبول' },
    badgeClass: 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]',
    description: {
      fr: 'Pièce conforme et validée.',
      en: 'Document verified and approved.',
      ar: 'الوثيقة مطابقة ومقبولة.',
    },
  },
  rejected: {
    label: {
      fr: 'Refusé — à remplacer',
      en: 'Rejected — Replace',
      ar: 'مرفوض — يرجى الاستبدال',
    },
    badgeClass: 'border-red-300 bg-red-100 text-red-800',
    description: {
      fr: 'Pièce non conforme ou illisible, merci de la déposer à nouveau.',
      en: 'Document non-compliant or unreadable; please upload a new copy.',
      ar: 'الوثيقة غير مطابقة أو غير واضحة، يرجى إعادة إيداعها.',
    },
  },
}

export function getDocumentStatusMeta(locale: Locale = 'fr'): Record<
  DocumentStatus,
  { label: string; badgeClass: string; description: string }
> {
  const out = {} as Record<
    DocumentStatus,
    { label: string; badgeClass: string; description: string }
  >
  for (const key of Object.keys(STATUS_META_I18N) as DocumentStatus[]) {
    out[key] = {
      label: pick(STATUS_META_I18N[key].label, locale),
      badgeClass: STATUS_META_I18N[key].badgeClass,
      description: pick(STATUS_META_I18N[key].description, locale),
    }
  }
  return out
}

export const DOCUMENT_STATUS_META = getDocumentStatusMeta('fr')

type RawExpectedDoc = {
  key: string
  label: LocalizedText
  description: LocalizedText
  required: boolean
}

const EXPECTED_DOCS_I18N: Record<string, RawExpectedDoc[]> = {
  Automobile: [
    {
      key: 'constat_amiable',
      label: {
        fr: 'Constat amiable d’accident',
        en: 'Amicable accident report',
        ar: 'محضر المعاينة الودية للحادث',
      },
      description: {
        fr: 'Recto/verso signé par les parties concernées ou procès-verbal.',
        en: 'Front and back signed by involved parties, or official police report.',
        ar: 'نسخة أمامية وخلفية موقعة من الأطراف المعنية أو محضر رسمي.',
      },
      required: true,
    },
    {
      key: 'permis_conduire',
      label: {
        fr: 'Permis de conduire',
        en: 'Driver’s license',
        ar: 'رخصة السياقة',
      },
      description: {
        fr: 'Copie lisible recto/verso du conducteur au moment du sinistre.',
        en: 'Clear front/back copy of the driver’s license at the time of the incident.',
        ar: 'نسخة واضحة للوجهين لرخصة سائق المركبة وقت الحادث.',
      },
      required: true,
    },
    {
      key: 'carte_grise',
      label: {
        fr: 'Carte grise du véhicule',
        en: 'Vehicle registration certificate',
        ar: 'البطاقة الرمادية للمركبة',
      },
      description: {
        fr: 'Certificat d’immatriculation correspondant au contrat.',
        en: 'Registration document matching the insured policy.',
        ar: 'شهادة ترقيم المركبة المطابقة لعقد التأمين.',
      },
      required: true,
    },
    {
      key: 'photos_degats',
      label: {
        fr: 'Photos des dégâts (multi-angles)',
        en: 'Damage photos (multiple angles)',
        ar: 'صور الأضرار (من عدة زوايا)',
      },
      description: {
        fr: 'Vues d’ensemble et gros plans des zones endommagées.',
        en: 'Wide shots and close-up views of all damaged areas.',
        ar: 'صور شاملة ومقربة لجميع الأجزاء المتضررة من المركبة.',
      },
      required: true,
    },
    {
      key: 'attestation_assurance',
      label: {
        fr: 'Attestation / police d’assurance',
        en: 'Insurance certificate / policy',
        ar: 'شهادة أو عقد التأمين',
      },
      description: {
        fr: 'Copie du contrat ou attestation en cours de validité.',
        en: 'Copy of the valid insurance policy or certificate.',
        ar: 'نسخة من عقد التأمين أو الشهادة سارية المفعول.',
      },
      required: false,
    },
  ],
  Habitation: [
    {
      key: 'declaration_circonstances',
      label: {
        fr: 'Déclaration détaillée des circonstances',
        en: 'Detailed incident statement',
        ar: 'تصريح مفصل بظروف الحادث',
      },
      description: {
        fr: 'Description datée et signée du sinistre habitation.',
        en: 'Dated and signed description of the home incident.',
        ar: 'وصف مؤرخ وموقع لظروف الحادث المنزلي.',
      },
      required: true,
    },
    {
      key: 'photos_sinistre',
      label: {
        fr: 'Photos des dommages',
        en: 'Damage photographs',
        ar: 'صور الأضرار',
      },
      description: {
        fr: 'Photographies des pièces ou biens endommagés.',
        en: 'Clear photos of the affected rooms or property.',
        ar: 'صور واضحة للغرف أو الممتلكات المتضررة.',
      },
      required: true,
    },
    {
      key: 'justificatif_propriete',
      label: {
        fr: 'Acte de propriété ou bail',
        en: 'Ownership deed or lease agreement',
        ar: 'عقد الملكية أو عقد الإيجار',
      },
      description: {
        fr: 'Justificatif d’occupation du logement assuré.',
        en: 'Proof of ownership or tenancy for the insured home.',
        ar: 'وثيقة تثبت شغل المسكن المؤمَّن عليه.',
      },
      required: true,
    },
    {
      key: 'devis_reparation',
      label: {
        fr: 'Devis de réparation ou factures',
        en: 'Repair estimate or invoices',
        ar: 'فاتورة أو تقدير تكلفة الإصلاح',
      },
      description: {
        fr: 'Estimation initiale des travaux ou justificatifs d’achat.',
        en: 'Initial repair quote or purchase receipts.',
        ar: 'تقدير أولي للأشغال أو فواتير الشراء.',
      },
      required: false,
    },
  ],
  'Multirisque professionnelle': [
    {
      key: 'rapport_incident',
      label: {
        fr: 'Rapport circonstancié du sinistre',
        en: 'Detailed commercial incident report',
        ar: 'تقرير مفصل عن الحادث المهني',
      },
      description: {
        fr: 'Description de l’incident et des biens professionnels impactés.',
        en: 'Description of the event and impacted business assets.',
        ar: 'وصف الحادث والممتلكات المهنية المتضررة.',
      },
      required: true,
    },
    {
      key: 'photos_locaux',
      label: {
        fr: 'Photos des locaux / équipements',
        en: 'Premises & equipment photos',
        ar: 'صور المحلات أو المعدات المتضررة',
      },
      description: {
        fr: 'Preuves visuelles des dommages constatés sur site.',
        en: 'Visual evidence of on-site damage.',
        ar: 'صور توثق الأضرار المسجلة في الموقع.',
      },
      required: true,
    },
    {
      key: 'registre_commerce',
      label: {
        fr: 'Copie du registre de commerce / justificatif pro',
        en: 'Commercial register / business proof',
        ar: 'نسخة من السجل التجاري أو إثبات النشاط',
      },
      description: {
        fr: 'Document d’identification de l’activité assurée.',
        en: 'Official business registration matching the policy.',
        ar: 'وثيقة رسمية تثبت النشاط التجاري المؤمَّن عليه.',
      },
      required: true,
    },
    {
      key: 'inventaire_pertes',
      label: {
        fr: 'État estimatif des pertes ou devis',
        en: 'Estimated loss inventory or repair quote',
        ar: 'جرد تقديري للخسائر أو عرض إصلاح',
      },
      description: {
        fr: 'Liste chiffrée préliminaire des réparations ou pertes.',
        en: 'Preliminary itemized estimate of losses or repairs.',
        ar: 'قائمة تقديرية أولية للخسائر أو تكاليف الإصلاح.',
      },
      required: false,
    },
  ],
  Voyage: [
    {
      key: 'passeport_billet',
      label: {
        fr: 'Passeport et titre de transport',
        en: 'Passport and travel ticket',
        ar: 'جواز السفر وتذكرة السفر',
      },
      description: {
        fr: 'Copie des pages d’identité et billets de voyage.',
        en: 'Copy of passport identity pages and travel tickets.',
        ar: 'نسخة من صفحات الهوية في جواز السفر وتذاكر السفر.',
      },
      required: true,
    },
    {
      key: 'justificatif_evenement',
      label: {
        fr: 'Justificatif médical ou attestation transporteur',
        en: 'Medical certificate or carrier attestation',
        ar: 'شهادة طبية أو شهادة من شركة النقل',
      },
      description: {
        fr: 'Certificat médical, rapport d’annulation ou de perte bagages.',
        en: 'Medical report, cancellation notice, or baggage loss report.',
        ar: 'شهادة طبية أو إثبات إلغاء الرحلة أو ضياع الأمتعة.',
      },
      required: true,
    },
    {
      key: 'factures_frais',
      label: {
        fr: 'Factures et reçus de frais engagés',
        en: 'Receipts and expense invoices',
        ar: 'فواتير وإيصالات المصاريف',
      },
      description: {
        fr: 'Originaux scannés des dépenses liées au sinistre.',
        en: 'Scanned originals of incident-related expenses.',
        ar: 'نسخ ممسوحة من الفواتير الأصلية للمصاريف.',
      },
      required: false,
    },
  ],
  'Responsabilité civile': [
    {
      key: 'declaration_rc',
      label: {
        fr: 'Déclaration des faits et coordonnées du tiers',
        en: 'Incident statement & third-party details',
        ar: 'تصريح بالوقائع وبيانات الطرف الثالث',
      },
      description: {
        fr: 'Circonstances détaillées et identification du tiers lésé.',
        en: 'Detailed facts and contact details of the affected third party.',
        ar: 'تفاصيل الواقعة وهوية الطرف المتضرر.',
      },
      required: true,
    },
    {
      key: 'piece_identite',
      label: {
        fr: 'Pièce d’identité du souscripteur',
        en: 'Policyholder ID document',
        ar: 'بطاقة الهوية للمؤمَّن له',
      },
      description: {
        fr: 'Carte nationale d’identité biométrique ou passeport.',
        en: 'Biometric national ID card or passport.',
        ar: 'بطاقة التعريف الوطنية البيومترية أو جواز السفر.',
      },
      required: true,
    },
    {
      key: 'justificatifs_dommages',
      label: {
        fr: 'Photos ou justificatifs des dommages causés',
        en: 'Photos or proof of third-party damages',
        ar: 'صور أو إثباتات الأضرار المسببة',
      },
      description: {
        fr: 'Tout élément permettant d’évaluer le préjudice.',
        en: 'Any supporting evidence to assess the claimed damage.',
        ar: 'أي وثيقة أو صورة تساعد على تقييم الضرر.',
      },
      required: false,
    },
  ],
}

export function getExpectedDocumentsForContractType(
  contractType: string | null | undefined,
  locale: Locale = 'fr'
): ExpectedDocumentItem[] {
  let raw = EXPECTED_DOCS_I18N.Automobile
  if (contractType) {
    const exact = EXPECTED_DOCS_I18N[contractType.trim()]
    if (exact) {
      raw = exact
    } else {
      const lower = contractType.toLowerCase()
      if (lower.includes('auto')) raw = EXPECTED_DOCS_I18N.Automobile
      else if (lower.includes('habit')) raw = EXPECTED_DOCS_I18N.Habitation
      else if (lower.includes('voyage')) raw = EXPECTED_DOCS_I18N.Voyage
      else if (lower.includes('pro')) {
        raw = EXPECTED_DOCS_I18N['Multirisque professionnelle']
      } else raw = EXPECTED_DOCS_I18N['Responsabilité civile']
    }
  }

  return raw.map((item) => ({
    key: item.key,
    aliases: [item.key, item.label.fr, item.label.en, item.label.ar],
    label: pick(item.label, locale),
    description: pick(item.description, locale),
    required: item.required,
  }))
}

export function matchUploadedDocumentToExpected<
  T extends { document_id: string; document_type: string },
>(expected: ExpectedDocumentItem, uploadedDocs: T[]): T | null {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .trim()

  const normalizedAliases = expected.aliases.map(norm)

  return (
    uploadedDocs.find((doc) => {
      const docType = norm(doc.document_type)
      return normalizedAliases.some(
        (alias) =>
          docType === alias ||
          docType.includes(alias) ||
          alias.includes(docType)
      )
    }) || null
  )
}

export function translateContractType(
  contractType: string | null | undefined,
  locale: Locale
): string {
  if (!contractType) return '—'
  const map: Record<string, LocalizedText> = {
    Automobile: { fr: 'Automobile', en: 'Motor / Auto', ar: 'تأمين السيارات' },
    Habitation: { fr: 'Habitation', en: 'Home', ar: 'تأمين السكن' },
    Voyage: { fr: 'Voyage', en: 'Travel', ar: 'تأمين السفر' },
    'Responsabilité civile': {
      fr: 'Responsabilité civile',
      en: 'Civil Liability',
      ar: 'المسؤولية المدنية',
    },
    'Multirisque professionnelle': {
      fr: 'Multirisque professionnelle',
      en: 'Commercial Multi-Risk',
      ar: 'متعدد الأخطار المهنية',
    },
  }
  const found = map[contractType.trim()]
  return found ? pick(found, locale) : contractType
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
}

const RAW_AGENCIES = [
  { id: 'alger-centre', name: 'Agence Alger Centre', wilaya: 'Alger', baladia: 'Alger Centre', address: 'Boulevard Didouche Mourad, Alger Centre', phone: '+213 21 00 00 01', lat: 36.7753, lng: 3.0588 },
  { id: 'blida', name: 'Agence Blida', wilaya: 'Blida', baladia: 'Blida', address: 'Rue Critli Mokhtar, Centre-ville, Blida', phone: '+213 25 00 00 02', lat: 36.47, lng: 2.8277 },
  { id: 'boumerdes', name: 'Agence Boumerdès', wilaya: 'Boumerdès', baladia: 'Boumerdès', address: 'Cité Administrative, Boumerdès', phone: '+213 24 00 00 03', lat: 36.7594, lng: 3.4772 },
  { id: 'chlef', name: 'Agence Chlef', wilaya: 'Chlef', baladia: 'Chlef', address: 'Avenue de l’Indépendance, Chlef', phone: '+213 27 00 00 04', lat: 36.1653, lng: 1.3345 },
  { id: 'tizi-ouzou', name: 'Agence Tizi Ouzou', wilaya: 'Tizi Ouzou', baladia: 'Tizi Ouzou', address: 'Boulevard Stiti Ali, Nouvelle Ville, Tizi Ouzou', phone: '+213 26 00 00 05', lat: 36.7169, lng: 4.0497 },
  { id: 'bejaia', name: 'Agence Béjaïa', wilaya: 'Béjaïa', baladia: 'Béjaïa', address: 'Boulevard de la Liberté, Béjaïa', phone: '+213 34 00 00 06', lat: 36.7515, lng: 5.0557 },
  { id: 'setif', name: 'Agence Sétif', wilaya: 'Sétif', baladia: 'Sétif', address: 'Avenue du 1er Novembre, Sétif', phone: '+213 36 00 00 07', lat: 36.1898, lng: 5.4108 },
  { id: 'constantine', name: 'Agence Constantine', wilaya: 'Constantine', baladia: 'Constantine', address: 'Rue Larbi Ben M’hidi, Constantine', phone: '+213 31 00 00 08', lat: 36.365, lng: 6.6147 },
  { id: 'annaba', name: 'Agence Annaba', wilaya: 'Annaba', baladia: 'Annaba', address: 'Cours de la Révolution, Annaba', phone: '+213 38 00 00 09', lat: 36.9, lng: 7.7667 },
  { id: 'batna', name: 'Agence Batna', wilaya: 'Batna', baladia: 'Batna', address: 'Allées Ben Boulaïd, Batna', phone: '+213 33 00 00 10', lat: 35.5559, lng: 6.1741 },
  { id: 'oran', name: 'Agence Oran', wilaya: 'Oran', baladia: 'Oran', address: 'Boulevard de la Soummam, Oran', phone: '+213 41 00 00 11', lat: 35.6971, lng: -0.6308 },
  { id: 'mostaganem', name: 'Agence Mostaganem', wilaya: 'Mostaganem', baladia: 'Mostaganem', address: 'Centre-ville, Mostaganem', phone: '+213 45 00 00 12', lat: 35.9311, lng: 0.0892 },
]

export function getGamAgencies(locale: Locale = 'fr'): GamAgency[] {
  const hours = pick(
    {
      fr: 'Dim–Jeu : 08h30 – 16h30',
      en: 'Sun–Thu: 08:30 – 16:30',
      ar: 'الأحد–الخميس: 08:30 – 16:30',
    },
    locale
  )
  const suffix = pick(
    { fr: '(adresse démo)', en: '(demo address)', ar: '(عنوان تجريبي)' },
    locale
  )
  return RAW_AGENCIES.map((a) => ({
    ...a,
    address: `${a.address} ${suffix}`,
    hours,
  }))
}

export const GAM_AGENCIES = getGamAgencies('fr')

export function getHomeAssistanceOptions(locale: Locale = 'fr') {
  const avail = pick(
    {
      fr: '7j/7 — 24h/24 (numéro démo à confirmer par GAM)',
      en: '24/7 service (demo number pending GAM confirmation)',
      ar: 'متاح 24/7 (رقم تجريبي بانتظار تأكيد GAM)',
    },
    locale
  )
  return [
    {
      id: 'vitrerie',
      label: pick({ fr: 'Assistance vitrerie', en: 'Glazing assistance', ar: 'مساعدة الزجاج' }, locale),
      description: pick(
        {
          fr: 'Bris de vitre extérieure, sécurisation provisoire et intervention rapide.',
          en: 'Broken exterior glass, emergency securing, and rapid repair.',
          ar: 'كسر الزجاج الخارجي، تأمين مؤقت وتدخل سريع.',
        },
        locale
      ),
      phone: '+213 21 00 10 10',
      availability: avail,
    },
    {
      id: 'serrurerie',
      label: pick({ fr: 'Assistance serrurerie', en: 'Locksmith assistance', ar: 'مساعدة الأقفال' }, locale),
      description: pick(
        {
          fr: 'Porte claquée, perte ou vol de clés, ouverture et remplacement de cylindre.',
          en: 'Locked-out door, lost or stolen keys, unlocking and cylinder replacement.',
          ar: 'باب مغلق، ضياع أو سرقة المفاتيح، فتح واستبدال القفل.',
        },
        locale
      ),
      phone: '+213 21 00 10 20',
      availability: avail,
    },
    {
      id: 'electricite',
      label: pick({ fr: 'Assistance électricité', en: 'Electrical assistance', ar: 'مساعدة الكهرباء' }, locale),
      description: pick(
        {
          fr: 'Panne électrique d’urgence, court-circuit ou mise en sécurité du tableau.',
          en: 'Emergency power outage, short circuit, or electrical panel securing.',
          ar: 'عطل كهربائي طارئ، تماس كهربائي أو تأمين اللوحة الكهربائية.',
        },
        locale
      ),
      phone: '+213 21 00 10 30',
      availability: avail,
    },
    {
      id: 'plomberie',
      label: pick({ fr: 'Assistance plomberie', en: 'Plumbing assistance', ar: 'مساعدة السباكة' }, locale),
      description: pick(
        {
          fr: 'Fuite d’eau importante, dégât des eaux ou canalisation rompue.',
          en: 'Major water leak, water damage, or burst pipe emergency.',
          ar: 'تسرب مياه كبير، أضرار المياه أو انكسار أنبوب.',
        },
        locale
      ),
      phone: '+213 21 00 10 40',
      availability: avail,
    },
  ]
}

export function getAutoqualInfo(locale: Locale = 'fr') {
  return {
    name: pick(
      {
        fr: 'Garage AUTOQUAL — Partenaire GAM Assurance',
        en: 'AUTOQUAL Garage — GAM Assurance Partner',
        ar: 'ورشة AUTOQUAL — الشريك المعتمد لـ GAM للتأمين',
      },
      locale
    ),
    summary: pick(
      {
        fr: 'Centre agréé spécialisé en réparation automobile, carrosserie, peinture et expertise sinistre en partenariat avec GAM Assurance.',
        en: 'Certified auto repair, bodywork, paint, and claims inspection center partnered with GAM Assurance.',
        ar: 'مركز معتمد متخصص في إصلاح السيارات والهيكل والطلاء ومعاينة الحوادث بالشراكة مع GAM للتأمين.',
      },
      locale
    ),
    phone: '+213 21 00 20 00',
    website: 'https://www.gam.dz',
    location: pick(
      {
        fr: 'Zone Industrielle Oued Smar, Alger (localisation démo à confirmer par GAM)',
        en: 'Oued Smar Industrial Zone, Algiers (demo location pending GAM confirmation)',
        ar: 'المنطقة الصناعية واد السمار، الجزائر (موقع تجريبي بانتظار تأكيد GAM)',
      },
      locale
    ),
    lat: 36.7117,
    lng: 3.1753,
  }
}

export function getRoadsideAssistance(locale: Locale = 'fr') {
  return {
    title: pick(
      {
        fr: 'Assistance Routière (Automobile)',
        en: 'Roadside Assistance (Auto)',
        ar: 'المساعدة على الطريق (السيارات)',
      },
      locale
    ),
    phone: '+213 21 00 30 00',
    note: pick(
      {
        fr: 'Dépannage, remorquage et assistance 24h/24 en cas de panne ou d’accident (numéro démo à confirmer par GAM).',
        en: '24/7 breakdown, towing, and roadside help in case of accident (demo number pending GAM confirmation).',
        ar: 'إصلاح الأعطال والسحب والمساعدة 24/24 في حالة عطل أو حادث (رقم تجريبي بانتظار تأكيد GAM).',
      },
      locale
    ),
  }
}

export function getEmergencyNumbers(locale: Locale = 'fr') {
  return [
    {
      label: pick(
        {
          fr: 'Protection Civile (Pompiers / Secours)',
          en: 'Civil Protection (Fire / Rescue)',
          ar: 'الحماية المدنية (الإطفاء والإنقاذ)',
        },
        locale
      ),
      number: '14',
      tel: '14',
    },
    {
      label: pick(
        {
          fr: 'Police Secours (Sûreté Nationale)',
          en: 'Police Emergency (National Security)',
          ar: 'الشرطة (الأمن الوطني)',
        },
        locale
      ),
      number: '1548',
      tel: '1548',
    },
    {
      label: pick(
        {
          fr: 'Gendarmerie Nationale',
          en: 'National Gendarmerie',
          ar: 'الدرك الوطني',
        },
        locale
      ),
      number: '1055',
      tel: '1055',
    },
    {
      label: pick(
        {
          fr: 'SAMU / Urgences Médicales',
          en: 'SAMU / Medical Emergencies',
          ar: 'الإسعاف الطبي الاستعجالي',
        },
        locale
      ),
      number: '115',
      tel: '115',
    },
  ]
}

export function getGamFaqItems(locale: Locale = 'fr') {
  const items: { id: string; q: LocalizedText; a: LocalizedText }[] = [
    {
      id: 'faq-1',
      q: {
        fr: 'Quelles sont les étapes pour déclarer un sinistre ?',
        en: 'What are the steps to declare a claim?',
        ar: 'ما هي خطوات التصريح بحادث؟',
      },
      a: {
        fr: '1) Déposez immédiatement une pré-déclaration depuis votre espace client (Sinistres) avec vos pièces attendues. 2) Présentez-vous dans l’agence GAM la plus proche sous 6 jours ouvrables pour la déclaration officielle.',
        en: '1) Submit an online pre-declaration from Claims with your expected documents. 2) Visit the nearest GAM agency within 6 working days to complete the official claim declaration.',
        ar: '1) قدّم تصريحاً مسبقاً فوراً من قسم الحوادث مع إرفاق الوثائق المطلوبة. 2) توجّه إلى أقرب وكالة GAM خلال 6 أيام عمل لإتمام التصريح الرسمي.',
      },
    },
    {
      id: 'faq-2',
      q: {
        fr: 'La pré-déclaration en ligne remplace-t-elle la déclaration officielle ?',
        en: 'Does online pre-declaration replace the official claim declaration?',
        ar: 'هل يغني التصريح المسبق عبر الإنترنت عن التصريح الرسمي؟',
      },
      a: {
        fr: 'Non. La pré-déclaration notifie votre agence et prépare votre dossier documentaire, mais la déclaration officielle en agence GAM reste obligatoire sous 6 jours ouvrables.',
        en: 'No. Pre-declaration notifies your agency and prepares your documents in advance, but an in-person official declaration at a GAM agency remains mandatory within 6 working days.',
        ar: 'لا. التصريح المسبق يُعلم وكالتك ويجهّز وثائقك مسبقاً، لكن التصريح الرسمي لدى وكالة GAM يبقى إلزامياً خلال 6 أيام عمل.',
      },
    },
    {
      id: 'faq-3',
      q: {
        fr: 'Comment renouveler mon contrat avant échéance ?',
        en: 'How can I renew my policy before expiry?',
        ar: 'كيف يمكنني تجديد عقدي قبل انتهاء صلاحيته؟',
      },
      a: {
        fr: 'Votre tableau de bord affiche un compte à rebours et une alerte 10 jours avant expiration. Cliquez sur Nouveau devis pour modifier vos garanties ou sur Mon agence pour reconduire le même contrat.',
        en: 'Your dashboard displays an expiry countdown and a 10-day warning. Click New Quote to change coverage or My Agency to renew the same policy.',
        ar: 'تعرض لوحة التحكم عداً تنازلياً وتنبيهاً قبل 10 أيام من الانتهاء. اختر عرض أسعار جديد لتعديل الضمانات أو وكالتي لتجديد نفس العقد.',
      },
    },
    {
      id: 'faq-4',
      q: {
        fr: 'Comment ajouter un autre contrat GAM à mon compte ?',
        en: 'How do I link another GAM policy to my account?',
        ar: 'كيف أضيف عقداً آخر من GAM إلى حسابي؟',
      },
      a: {
        fr: 'Sur votre tableau de bord, cliquez sur « Rechercher / ajouter un autre contrat » puis renseignez le numéro de police et le nom du souscripteur.',
        en: 'From your dashboard, click "Search / add another policy" and enter your policy number and policyholder name.',
        ar: 'من لوحة التحكم، انقر على "البحث / إضافة عقد آخر" ثم أدخل رقم العقد واسم المؤمَّن له.',
      },
    },
    {
      id: 'faq-5',
      q: {
        fr: 'Comment mes données personnelles sont-elles protégées ?',
        en: 'How is my personal data protected?',
        ar: 'كيف تتم حماية بياناتي الشخصية؟',
      },
      a: {
        fr: 'Conformément aux lois 18-07 et 25-11 : cloisonnement strict par compte (RLS), lien exclusif par police, stockage privé à liens signés temporaires et masquage automatique des identifiants avant tout traitement IA.',
        en: 'Aligned with Algerian Laws 18-07 and 25-11: strict per-account Row Level Security, exclusive policy ownership, private signed-URL document storage, and automatic PII redaction before AI processing.',
        ar: 'وفقاً للقانونين 18-07 و25-11: عزل صارم للبيانات لكل حساب (RLS)، ربط حصري لكل عقد، تخزين خاص للوثائق بروابط مؤقتة، وإخفاء تلقائي للبيانات الشخصية قبل معالجة الذكاء الاصطناعي.',
      },
    },
  ]

  return items.map((item) => ({
    id: item.id,
    question: pick(item.q, locale),
    answer: pick(item.a, locale),
  }))
}

export type QuotePackOption = {
  packName: string
  annualPremiumDzd: number
  guarantees: string[]
  tradeOff: string
  recommendedFor: string
}

type RawQuotePack = {
  packName: string
  annualPremiumDzd: number
  guarantees: LocalizedText[]
  tradeOff: LocalizedText
  recommendedFor: LocalizedText
}

const PROTOTYPE_PACKS_I18N: Record<string, RawQuotePack[]> = {
  Automobile: [
    {
      packName: 'Pack Économique (RC)',
      annualPremiumDzd: 12500,
      guarantees: [
        { fr: 'Responsabilité Civile obligatoire', en: 'Mandatory Civil Liability', ar: 'المسؤولية المدنية الإجبارية' },
        { fr: 'Défense et Recours', en: 'Legal Defense & Recourse', ar: 'الدفاع والطعن القانوني' },
      ],
      tradeOff: {
        fr: 'Ne couvre pas les dommages subis par votre propre véhicule ni le vol.',
        en: 'Does not cover damage to your own vehicle or theft.',
        ar: 'لا يغطي أضرار مركبتك الخاصة ولا السرقة.',
      },
      recommendedFor: {
        fr: 'Budget serré ou véhicule ancien.',
        en: 'Tight budget or older vehicle.',
        ar: 'ميزانية محدودة أو مركبة قديمة.',
      },
    },
    {
      packName: 'Pack RC + Bris de glace',
      annualPremiumDzd: 24500,
      guarantees: [
        { fr: 'Responsabilité Civile', en: 'Civil Liability', ar: 'المسؤولية المدنية' },
        { fr: 'Bris de glace', en: 'Glass breakage', ar: 'كسر الزجاج' },
        { fr: 'Assistance dépannage de base', en: 'Basic roadside assistance', ar: 'مساعدة أساسية على الطريق' },
      ],
      tradeOff: {
        fr: 'Pas de couverture collision responsable ni tous risques.',
        en: 'No at-fault collision or comprehensive coverage.',
        ar: 'لا يشمل تغطية التصادم أو جميع الأخطار.',
      },
      recommendedFor: {
        fr: 'Usage urbain quotidien avec protection vitrage.',
        en: 'Daily urban driving with glass coverage.',
        ar: 'استخدام يومي داخل المدينة مع حماية الزجاج.',
      },
    },
    {
      packName: 'Pack Collision',
      annualPremiumDzd: 45000,
      guarantees: [
        { fr: 'Responsabilité Civile', en: 'Civil Liability', ar: 'المسؤولية المدنية' },
        { fr: 'Dommages Collision', en: 'Collision Damage', ar: 'أضرار التصادم' },
        { fr: 'Vol & Incendie', en: 'Theft & Fire', ar: 'السرقة والحريق' },
        { fr: 'Bris de glace + Assistance routière', en: 'Glass + Roadside Assistance', ar: 'كسر الزجاج + المساعدة على الطريق' },
      ],
      tradeOff: {
        fr: 'Dommages couverts uniquement en cas de collision avec tiers identifié.',
        en: 'Damage covered only on collision with an identified third party.',
        ar: 'تغطية الأضرار فقط في حالة التصادم مع طرف ثالث محدد.',
      },
      recommendedFor: {
        fr: 'Bon équilibre budget / protection pour véhicule récent.',
        en: 'Balanced budget and coverage for recent vehicles.',
        ar: 'توازن جيد بين الميزانية والحماية للمركبات الحديثة.',
      },
    },
    {
      packName: 'Pack Tous Risques',
      annualPremiumDzd: 85000,
      guarantees: [
        { fr: 'Toutes garanties RC & Tous accidents', en: 'Comprehensive All-Risk Damage', ar: 'تغطية شاملة لجميع الحوادث' },
        { fr: 'Vol, Incendie & Bris de glace', en: 'Theft, Fire & Glass', ar: 'السرقة والحريق وكسر الزجاج' },
        { fr: 'Assistance 24/7 + AUTOQUAL', en: '24/7 Roadside + AUTOQUAL Center', ar: 'مساعدة 24/7 + مركز AUTOQUAL' },
      ],
      tradeOff: {
        fr: 'Prime plus élevée ; franchise applicable selon conditions GAM.',
        en: 'Higher annual premium; deductible applies per GAM terms.',
        ar: 'قسط سنوي أعلى؛ تطبق نسبة تحمل وفق شروط GAM.',
      },
      recommendedFor: {
        fr: 'Protection maximale pour véhicule neuf ou de forte valeur.',
        en: 'Maximum protection for new or high-value vehicles.',
        ar: 'أقصى حماية للمركبات الجديدة أو ذات القيمة العالية.',
      },
    },
  ],
  Habitation: [
    {
      packName: 'Pack Base Habitation',
      annualPremiumDzd: 8500,
      guarantees: [
        { fr: 'Incendie & Explosion', en: 'Fire & Explosion', ar: 'الحريق والانفجار' },
        { fr: 'RC locative / propriétaire', en: 'Tenant / Owner Liability', ar: 'المسؤولية المدنية للسكن' },
      ],
      tradeOff: { fr: 'Hors dégâts des eaux et assistance domicile.', en: 'Excludes water damage and home assistance.', ar: 'لا يشمل أضرار المياه أو المساعدة المنزلية.' },
      recommendedFor: { fr: 'Couverture essentielle au meilleur prix.', en: 'Essential coverage at lowest cost.', ar: 'تغطية أساسية بأفضل سعر.' },
    },
    {
      packName: 'Pack Confort Habitation',
      annualPremiumDzd: 18000,
      guarantees: [
        { fr: 'Incendie & Dégâts des eaux', en: 'Fire & Water Damage', ar: 'الحريق وأضرار المياه' },
        { fr: 'Bris de glaces', en: 'Glass Breakage', ar: 'كسر الزجاج' },
        { fr: 'Assistance plomberie / serrurerie', en: 'Plumbing & Locksmith Help', ar: 'مساعدة السباكة والأقفال' },
      ],
      tradeOff: { fr: 'Plafond mobilier intermédiaire.', en: 'Mid-tier contents cap.', ar: 'سقف متوسط لتغطية الأثاث.' },
      recommendedFor: { fr: 'Appartements et résidences principales.', en: 'Apartments and primary residences.', ar: 'الشقق والمساكن الرئيسية.' },
    },
    {
      packName: 'Pack Premium Habitation',
      annualPremiumDzd: 32000,
      guarantees: [
        { fr: 'Multirisque complète + Vol mobilier', en: 'Full Multi-Risk + Contents Theft', ar: 'تغطية شاملة + سرقة الأثاث' },
        { fr: 'Catastrophes naturelles', en: 'Natural Disasters', ar: 'الكوارث الطبيعية' },
        { fr: 'Assistance 4 métiers 24/7', en: '24/7 4-Trade Home Assistance', ar: 'مساعدة منزلية 24/7 (4 تخصصات)' },
      ],
      tradeOff: { fr: 'Prime annuelle supérieure.', en: 'Higher annual premium.', ar: 'قسط سنوي أعلى.' },
      recommendedFor: { fr: 'Protection étendue du logement et des équipements.', en: 'Extended home and equipment protection.', ar: 'حماية موسعة للمسكن والتجهيزات.' },
    },
  ],
  Voyage: [
    {
      packName: 'Pack Base Voyage',
      annualPremiumDzd: 8500,
      guarantees: [
        { fr: 'Frais médicaux d’urgence à l’étranger', en: 'Emergency medical expenses abroad', ar: 'المصاريف الطبية الطارئة بالخارج' },
        { fr: 'Rapatriement sanitaire', en: 'Medical repatriation', ar: 'الإجلاء والترحيل الصحي' },
      ],
      tradeOff: { fr: 'Sans garantie annulation ni bagages.', en: 'No cancellation or baggage cover.', ar: 'دون تغطية الإلغاء أو الأمتعة.' },
      recommendedFor: { fr: 'Séjours courts et visa Schengen.', en: 'Short trips and Schengen visa.', ar: 'الرحلات القصيرة وتأشيرة شنغن.' },
    },
    {
      packName: 'Pack Confort Voyage',
      annualPremiumDzd: 12500,
      guarantees: [
        { fr: 'Frais médicaux étendus & Rapatriement', en: 'Extended Medical & Repatriation', ar: 'مصاريف طبية موسعة وإجلاء صحي' },
        { fr: 'Retard / perte de bagages', en: 'Delayed / Lost Baggage', ar: 'تأخر أو ضياع الأمتعة' },
      ],
      tradeOff: { fr: 'Plafond d’annulation limité.', en: 'Limited trip cancellation cap.', ar: 'سقف محدود لإلغاء الرحلة.' },
      recommendedFor: { fr: 'Voyages familiaux ou professionnels.', en: 'Family or business trips.', ar: 'رحلات عائلية أو مهنية.' },
    },
    {
      packName: 'Pack Premium Voyage',
      annualPremiumDzd: 24500,
      guarantees: [
        { fr: 'Plafond médical élevé + Annulation', en: 'High Medical Cap + Trip Cancellation', ar: 'سقف طبي مرتفع + إلغاء الرحلة' },
        { fr: 'Bagages & Assistance juridique à l’étranger', en: 'Baggage & Legal Help Abroad', ar: 'الأمتعة والمساعدة القانونية بالخارج' },
      ],
      tradeOff: { fr: 'Coût plus élevé pour un seul court séjour.', en: 'Higher cost for a single short trip.', ar: 'تكلفة أعلى لرحلة واحدة قصيرة.' },
      recommendedFor: { fr: 'Voyages fréquents ou longs séjours.', en: 'Frequent travelers or long stays.', ar: 'المسافرين المتكررين أو الإقامات الطويلة.' },
    },
  ],
  'Responsabilité civile': [
    {
      packName: 'Pack Économique RC',
      annualPremiumDzd: 8500,
      guarantees: [
        { fr: 'RC Chef de famille / vie privée', en: 'Family & Personal Civil Liability', ar: 'المسؤولية المدنية العائلية والشخصية' },
        { fr: 'Défense pénale', en: 'Legal Defense', ar: 'الدفاع القانوني' },
      ],
      tradeOff: { fr: 'Plafond d’indemnisation standard.', en: 'Standard indemnity limit.', ar: 'سقف تعويض قياسي.' },
      recommendedFor: { fr: 'Protection civile du quotidien.', en: 'Everyday personal liability.', ar: 'حماية مدنية يومية.' },
    },
    {
      packName: 'Pack Confort RC',
      annualPremiumDzd: 18000,
      guarantees: [
        { fr: 'Dommages matériels et corporels étendus', en: 'Extended Property & Bodily Injury', ar: 'أضرار مادية وجسدية موسعة' },
        { fr: 'Protection juridique', en: 'Legal Protection', ar: 'الحماية القانونية' },
      ],
      tradeOff: { fr: 'Hors activité commerciale réglementée.', en: 'Excludes regulated commercial activity.', ar: 'لا يشمل النشاط التجاري المنظم.' },
      recommendedFor: { fr: 'Foyers souhaitant des plafonds renforcés.', en: 'Households seeking higher limits.', ar: 'الأسر الراغبة في سقوف حماية أعلى.' },
    },
    {
      packName: 'Pack Premium RC',
      annualPremiumDzd: 32000,
      guarantees: [
        { fr: 'RC haut plafond + Assistance juridique complète', en: 'High-Cap Liability + Full Legal Help', ar: 'سقف عالٍ + مساعدة قانونية شاملة' },
      ],
      tradeOff: { fr: 'Prime plus importante.', en: 'Higher premium.', ar: 'قسط سنوي أعلى.' },
      recommendedFor: { fr: 'Couverture maximale.', en: 'Maximum protection.', ar: 'تغطية قصوى.' },
    },
  ],
  'Multirisque professionnelle': [
    {
      packName: 'Pack Base Pro',
      annualPremiumDzd: 32000,
      guarantees: [
        { fr: 'Incendie locaux pro & RC Exploitation', en: 'Commercial Fire & Operations Liability', ar: 'حريق المحلات المهنية ومسؤولية الاستغلال' },
      ],
      tradeOff: { fr: 'Hors perte d’exploitation et bris de machines.', en: 'Excludes business interruption and machinery breakdown.', ar: 'لا يشمل خسارة الاستغلال وكسر الآلات.' },
      recommendedFor: { fr: 'Petits bureaux et commerces.', en: 'Small offices and shops.', ar: 'المكاتب الصغيرة والمحلات.' },
    },
    {
      packName: 'Pack Confort Pro',
      annualPremiumDzd: 62000,
      guarantees: [
        { fr: 'Locaux, stocks, dégâts des eaux & vol matériel', en: 'Premises, Stock, Water Damage & Theft', ar: 'المحلات والمخزون وأضرار المياه والسرقة' },
        { fr: 'RC Exploitation', en: 'Operations Liability', ar: 'مسؤولية الاستغلال' },
      ],
      tradeOff: { fr: 'Perte d’exploitation en option.', en: 'Business interruption optional.', ar: 'خسارة الاستغلال اختيارية.' },
      recommendedFor: { fr: 'PME et commerces en activité.', en: 'Active SMEs and retail businesses.', ar: 'المؤسسات الصغيرة والمتوسطة.' },
    },
    {
      packName: 'Pack Premium Pro',
      annualPremiumDzd: 110000,
      guarantees: [
        { fr: 'Multirisque intégrale + Bris de machines', en: 'Full Multi-Risk + Machinery Breakdown', ar: 'تغطية شاملة + كسر الآلات' },
        { fr: 'Perte d’exploitation & Protection juridique pro', en: 'Business Interruption & Legal Cover', ar: 'خسارة الاستغلال والحماية القانونية المهنية' },
      ],
      tradeOff: { fr: 'Budget annuel supérieur.', en: 'Higher annual budget.', ar: 'ميزانية سنوية أعلى.' },
      recommendedFor: { fr: 'Entreprises avec équipements critiques.', en: 'Businesses with critical equipment.', ar: 'الشركات ذات المعدات الحساسة.' },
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
  budgetDzd: number,
  locale: Locale = 'fr'
): RankedPackRecommendation[] {
  const options =
    PROTOTYPE_PACKS_I18N[contractType] || PROTOTYPE_PACKS_I18N.Automobile
  const numFmt = locale === 'en' ? 'en-US' : 'fr-FR'

  const scored = options.map((opt) => {
    const fitsBudget = opt.annualPremiumDzd <= budgetDzd
    const diff = opt.annualPremiumDzd - budgetDzd
    const score = fitsBudget
      ? 100000 + opt.annualPremiumDzd
      : 50000 - Math.abs(diff)
    return { opt, fitsBudget, diff, score }
  })

  scored.sort((a, b) => b.score - a.score)

  return scored.slice(0, 3).map((entry, idx) => {
    const budgetFormatted = budgetDzd.toLocaleString(numFmt)
    const remainingFormatted = (
      budgetDzd - entry.opt.annualPremiumDzd
    ).toLocaleString(numFmt)
    const diffFormatted = entry.diff.toLocaleString(numFmt)

    let reason: string
    if (entry.fitsBudget) {
      reason =
        idx === 0
          ? pick(
              {
                fr: `Meilleur niveau de couverture dans votre budget de ${budgetFormatted} DA (reste ${remainingFormatted} DA).`,
                en: `Best coverage level within your ${budgetFormatted} DZD budget (${remainingFormatted} DZD remaining).`,
                ar: `أفضل مستوى تغطية ضمن ميزانيتك البالغة ${budgetFormatted} دج (المتبقي ${remainingFormatted} دج).`,
              },
              locale
            )
          : pick(
              {
                fr: `Alternative économique dans votre budget (${entry.opt.recommendedFor.fr}).`,
                en: `More affordable option within your budget (${entry.opt.recommendedFor.en}).`,
                ar: `خيار اقتصادي ضمن ميزانيتك (${entry.opt.recommendedFor.ar}).`,
              },
              locale
            )
    } else {
      reason = pick(
        {
          fr: `Option supérieure (+${diffFormatted} DA au-dessus de votre budget) pour élargir vos garanties.`,
          en: `Upgrade option (+${diffFormatted} DZD above your budget) for broader coverage.`,
          ar: `خيار أعلى (+${diffFormatted} دج فوق الميزانية) للحصول على ضمانات أوسع.`,
        },
        locale
      )
    }

    return {
      packName: entry.opt.packName,
      annualPremiumDzd: entry.opt.annualPremiumDzd,
      guarantees: entry.opt.guarantees.map((g) => pick(g, locale)),
      tradeOff: pick(entry.opt.tradeOff, locale),
      recommendedFor: pick(entry.opt.recommendedFor, locale),
      rank: idx + 1,
      fitsBudget: entry.fitsBudget,
      priceGapDzd: entry.diff,
      reason,
    }
  })
}

/**
 * Privacy-first PII redaction before any AI processing (Laws 18-07 & 25-11 alignment).
 */
export function redactPII(
  input: string,
  locale: Locale = 'fr'
): {
  redactedText: string
  redactionsCount: number
  detectedTypes: string[]
} {
  let text = input
  const detected: Set<string> = new Set()
  let count = 0

  const rules: { type: string; regex: RegExp; placeholder: LocalizedText }[] = [
    {
      type: 'email',
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      placeholder: { fr: '[EMAIL_MASQUÉ]', en: '[EMAIL_REDACTED]', ar: '[بريد_مخفي]' },
    },
    {
      type: 'policy_number',
      regex: /\bPOL-\d{4}-\d{6}\b/gi,
      placeholder: { fr: '[POLICE_MASQUÉE]', en: '[POLICY_REDACTED]', ar: '[عقد_مخفي]' },
    },
    {
      type: 'ticket_number',
      regex: /(?:#GAM-\d{6}|REC-\d{8}-[A-Z0-9]{8})/gi,
      placeholder: { fr: '[TICKET_MASQUÉ]', en: '[TICKET_REDACTED]', ar: '[تذكرة_مخفية]' },
    },
    {
      type: 'plate',
      regex: /\b\d{3,6}-\d{2,3}-\d{2,4}(?:-\d{2})?\b/g,
      placeholder: { fr: '[IMMATRICULATION_MASQUÉE]', en: '[PLATE_REDACTED]', ar: '[ترقيم_مخفي]' },
    },
    {
      type: 'phone',
      regex: /(?:\+213|0)(?:5|6|7|2|3|4)\d[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}/g,
      placeholder: { fr: '[TÉLÉPHONE_MASQUÉ]', en: '[PHONE_REDACTED]', ar: '[هاتف_مخفي]' },
    },
  ]

  for (const rule of rules) {
    text = text.replace(rule.regex, () => {
      count += 1
      detected.add(rule.type)
      return pick(rule.placeholder, locale)
    })
  }

  return {
    redactedText: text,
    redactionsCount: count,
    detectedTypes: Array.from(detected),
  }
}

export function answerGamAssistantQuestion(
  rawQuestion: string,
  locale: Locale = 'fr'
): {
  answer: string
  sources: string[]
  redactedPrompt: string
  redactionsCount: number
  detectedTypes: string[]
  escalationSuggested: boolean
  locale: Locale
} {
  const { redactedText, redactionsCount, detectedTypes } = redactPII(
    rawQuestion,
    locale
  )
  const normalizeForMatch = (input: string) =>
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/[ىئ]/g, 'ي')
      .replace(/ؤ/g, 'و')

  const q = normalizeForMatch(redactedText)

  const knowledgeRules: {
    keywords: string[]
    answer: LocalizedText
    source: LocalizedText
  }[] = [
    {
      keywords: [
        'sinistre', 'accident', 'pre-declaration', 'predeclaration', '6 jours', 'declarer',
        'claim', 'crash', 'pre-declare', 'predeclare', 'working days', 'report', 'incident', 'file a claim',
        'حادث', 'تصريح', 'مسبق', 'ايام', 'تبليغ', 'الحوادث', 'اصرح',
      ],
      answer: {
        fr: 'Pour un sinistre : commencez par déposer une pré-déclaration dans votre espace (Menu → Sinistres → Effectuer une pré-déclaration) et joignez les pièces attendues. Important : la pré-déclaration ne remplace pas la déclaration officielle — vous disposez de 6 jours ouvrables pour vous rendre dans l’agence GAM la plus proche.',
        en: 'For a claim: start by submitting an online pre-declaration (Menu → Claims → New Pre-Declaration) and upload the expected supporting documents. Important: pre-declaration does not replace the official claim declaration — you must visit the nearest GAM agency within 6 working days.',
        ar: 'في حالة وقوع حادث: ابدأ بإيداع تصريح مسبق من فضائك (القائمة ← الحوادث ← إجراء تصريح مسبق) مع إرفاق الوثائق المطلوبة. هام: التصريح المسبق لا يعوّض التصريح الرسمي، ولديك مهلة 6 أيام عمل للتوجه إلى أقرب وكالة GAM.',
      },
      source: {
        fr: 'Procédure GAM V1 — Pré-déclaration et suivi sinistre',
        en: 'GAM V1 Procedure — Pre-declaration & Claims Tracking',
        ar: 'إجراءات GAM V1 — التصريح المسبق ومتابعة الحوادث',
      },
    },
    {
      keywords: [
        'piece', 'document', 'justificatif', 'constat', 'carte grise', 'permis', 'photo', 'statut',
        'upload', 'file', 'attachment', 'required', 'license', 'registration', 'checklist', 'paper',
        'وثيقه', 'وثائق', 'ملف', 'ملفات', 'رخصه', 'بطاقه', 'رماديه', 'صور', 'مطلوبه', 'معاينه',
      ],
      answer: {
        fr: 'Les pièces justificatives (PDF, JPG, PNG ou WEBP, 10 Mo max) peuvent être déposées dès la pré-déclaration ou ajoutées ensuite depuis « Sinistres ». Chaque pièce attendue affiche son statut (À fournir, En attente, En cours de vérification, Validé ou Refusé). Note : la liste actuelle est un référentiel prototype en attente de validation officielle par GAM.',
        en: 'Supporting documents (PDF, JPG, PNG, or WEBP, max 10 MB) can be uploaded right after pre-declaration or later from the Claims page. Each expected item displays its live status (Required, Pending, Under Review, Approved, or Rejected). Note: the current checklist is a configurable prototype pending official GAM confirmation.',
        ar: 'يمكن إيداع الوثائق الثبوتية (PDF أو JPG أو PNG أو WEBP بحد أقصى 10 ميغابايت) فور التصريح المسبق أو لاحقاً من صفحة الحوادث. تعرض كل وثيقة حالتها (مطلوب، قيد الانتظار، قيد المراجعة، مقبول أو مرفوض). ملاحظة: القائمة الحالية نموذج تجريبي بانتظار التأكيد الرسمي من GAM.',
      },
      source: {
        fr: 'Module Pièces justificatives — Espace Client GAM',
        en: 'Supporting Documents Module — GAM Customer Portal',
        ar: 'وحدة متابعة الوثائق — فضاء الزبون GAM',
      },
    },
    {
      keywords: [
        'renouvel', 'expir', 'echeance', '10 jours',
        'renew', 'renewal', 'expiry', 'expire', '10 days', 'contract', 'policy',
        'تجديد', 'اجدد', 'انتهاء', 'صلاحيه', 'عقد', 'عقود', '10 ايام',
      ],
      answer: {
        fr: 'Votre tableau de bord calcule automatiquement le compte à rebours avant échéance et affiche une alerte dès 10 jours avant expiration. Pour modifier vos garanties, utilisez « Mes devis » ; pour reconduire le même contrat, cliquez sur « Mon agence ».',
        en: 'Your dashboard automatically calculates your expiry countdown and alerts you starting 10 days before expiration. Click "New Quote" to change your coverage, or "My Agency" to renew the same contract at your GAM agency.',
        ar: 'تحسب لوحة التحكم تلقائياً العد التنازلي قبل انتهاء العقد وتعرض تنبيهاً قبل 10 أيام من الانتهاء. لتعديل الضمانات استخدم "عروض الأسعار"، ولتجديد نفس العقد انقر على "وكالتي".',
      },
      source: {
        fr: 'Procédure GAM V1 — Renouvellement de contrat',
        en: 'GAM V1 Procedure — Policy Renewal',
        ar: 'إجراءات GAM V1 — تجديد العقود',
      },
    },
    {
      keywords: [
        'devis', 'budget', 'pack', 'tarif', 'prix', 'prime', 'formule',
        'quote', 'price', 'pricing', 'premium', 'package', 'offer', 'compare',
        'عرض', 'اسعار', 'ميزانيه', 'سعر', 'قسط', 'اقساط', 'باقه',
      ],
      answer: {
        fr: 'Rendez-vous dans « Mes devis » : indiquez la branche souhaitée et votre budget en DZD. Le moteur transparent classe les 3 formules les plus adaptées avec garanties, compromis et écart de prix. Les tarifs affichés sont indicatifs (prototype) jusqu’à intégration du barème officiel GAM.',
        en: 'Go to "My Quotes": choose your insurance branch and enter your budget in DZD. Our transparent rule engine ranks the top 3 matching packs with guarantees, trade-offs, and upgrade gaps. Displayed premiums are indicative prototype values until GAM provides official tariff tables.',
        ar: 'انتقل إلى قسم "عروض الأسعار": اختر نوع التأمين وأدخل ميزانيتك بالدينار الجزائري. يقوم المحرك الشفاف بترتيب أفضل 3 باقات مناسبة مع عرض الضمانات والفروقات. الأسعار المعروضة تقديرية (نموذج تجريبي) إلى حين اعتماد التسعيرة الرسمية من GAM.',
      },
      source: {
        fr: 'Studio Devis — Recommandation budgétaire GAM',
        en: 'Quote Studio — Budget-First Recommendation Engine',
        ar: 'استوديو عروض الأسعار — التوصية حسب الميزانية',
      },
    },
    {
      keywords: [
        'reclamation', 'ticket', 'plainte', 'service client', 'call center',
        'complaint', 'support', 'issue', 'reply', 'message',
        'شكوي', 'شكاوي', 'تذكره', 'تذاكر', 'خدمه', 'الزبائن', 'دعم',
      ],
      answer: {
        fr: 'Dans « Réclamations », choisissez « Nouvelle réclamation » pour ouvrir un ticket (#GAM-XXXXXX) ou « Réclamation existante » pour poursuivre un échange ouvert et partager des documents avec le service client GAM.',
        en: 'In "Complaints", choose "New Complaint" to open a ticket (#GAM-XXXXXX) or "Existing Complaint" to reply on an open ticket and exchange documents with GAM customer support.',
        ar: 'في قسم "الشكاوى"، اختر "شكوى جديدة" لفتح تذكرة (#GAM-XXXXXX) أو "شكوى قائمة" لمتابعة محادثة مفتوحة وتبادل الوثائق مع خدمة الزبائن لـ GAM.',
      },
      source: {
        fr: 'Procédure GAM V1 — Ticketing & Réclamations',
        en: 'GAM V1 Procedure — Support Ticketing & Complaints',
        ar: 'إجراءات GAM V1 — نظام التذاكر والشكاوى',
      },
    },
    {
      keywords: [
        'agence', 'proche', 'assistance', 'depannage', 'autoqual', 'plomberie', 'serrurerie', 'vitrerie', 'electricite', 'urgence',
        'agency', 'nearest', 'location', 'roadside', 'towing', 'breakdown', 'garage', 'home', 'emergency', 'phone', 'help', 'number',
        'وكاله', 'وكالات', 'اقرب', 'مساعده', 'طوارئ', 'نجده', 'طريق', 'منزل', 'هاتف', 'ورشه', 'ارقام', 'استعجال',
      ],
      answer: {
        fr: 'La section « Agences & Utile » regroupe la recherche d’agence par wilaya ou GPS, l’assistance routière en 1 clic, le garage partenaire AUTOQUAL, l’assistance domiciliaire (vitrerie, serrurerie, électricité, plomberie) et les numéros d’urgence (14, 1548, 1055, 115).',
        en: 'The "Agencies & Help" section includes agency search by wilaya or GPS, one-tap roadside assistance, AUTOQUAL partner garage info, home assistance (glazing, locksmith, electrical, plumbing), and Algeria emergency numbers (14, 1548, 1055, 115).',
        ar: 'يضم قسم "الوكالات والمساعدة" البحث عن أقرب وكالة حسب الولاية أو الموقع الجغرافي (GPS)، المساعدة على الطريق بضغطة واحدة، معلومات ورشة AUTOQUAL، المساعدة المنزلية (الزجاج، الأقفال، الكهرباء، السباكة) وأرقام الطوارئ (14، 1548، 1055، 115).',
      },
      source: {
        fr: 'Guide GAM V1 — Agences, Assistance & Numéros Utiles',
        en: 'GAM V1 Guide — Agencies, Assistance & Useful Numbers',
        ar: 'دليل GAM V1 — الوكالات والمساعدة والأرقام المفيدة',
      },
    },
    {
      keywords: [
        'vidange', 'carnet', 'vehicule', 'pneu', 'filtre', 'controle technique', 'entretien',
        'vehicle', 'logbook', 'oil', 'tire', 'tyre', 'filter', 'inspection', 'maintenance', 'mileage',
        'مركبه', 'سياره', 'زيت', 'صيانه', 'دفتر', 'اطارات', 'مراقبه', 'تقنيه', 'فحص', 'مصفاه',
      ],
      answer: {
        fr: 'Si vous détenez un contrat Automobile, l’onglet « Carnet véhicule » suit votre vidange (date, kilométrage, intervalle), vos pneus, votre filtre à air et votre contrôle technique avec alerte 15 jours avant expiration.',
        en: 'If you hold an Auto insurance policy, the "Vehicle Logbook" tab tracks oil changes (date, mileage, interval), tyres, air filter, and technical inspection with a 15-day expiry alert.',
        ar: 'إذا كان لديك عقد تأمين سيارات، يتيح لك قسم "دفتر المركبة" متابعة تغيير الزيت (التاريخ، المسافة، الفاصل)، الإطارات، مصفاة الهواء والمراقبة التقنية مع تنبيه قبل 15 يوماً من انتهاء الصلاحية.',
      },
      source: {
        fr: 'Guide GAM V1 — Carnet d’entretien véhicule',
        en: 'GAM V1 Guide — Vehicle Maintenance Logbook',
        ar: 'دليل GAM V1 — دفتر صيانة المركبة',
      },
    },
    {
      keywords: [
        'ia', 'intelligence', 'cnn', 'vision', 'dommage', 'estimation',
        'ai', 'artificial', 'model', 'damage', 'computer vision', 'assistant', 'roadmap',
        'ذكاء', 'اصطناعي', 'رؤيه', 'نموذج', 'تقييم', 'اضرار',
      ],
      answer: {
        fr: 'Rôle de l’IA dans Impact GAM : 1) Aujourd’hui, cet Assistant GAM répond sur la base documentaire GAM en français, anglais et arabe avec masquage automatique des données personnelles (lois 18-07 et 25-11). 2) Feuille de route proposée à GAM : un modèle de vision par ordinateur (CNN) analysant les photos multi-angles d’un sinistre auto pour estimer la gravité et prioriser le dossier — toujours sous validation humaine d’un expert GAM.',
        en: 'AI role in Impact GAM: 1) Live today — this GAM Assistant answers in French, English, and Arabic from GAM documentation with automatic PII redaction (Laws 18-07 & 25-11). 2) Proposed roadmap for GAM approval — an in-house CNN computer vision model to assess multi-angle vehicle damage severity and flag urgent claims for human review by GAM experts.',
        ar: 'دور الذكاء الاصطناعي في Impact GAM: 1) مفعّل حالياً — مساعد GAM يجيب بالعربية والفرنسية والإنجليزية استناداً إلى وثائق GAM مع إخفاء تلقائي للبيانات الشخصية (القانونين 18-07 و25-11). 2) خارطة الطريق المقترحة لـ GAM — نموذج رؤية حاسوبية (CNN) لتحليل صور أضرار المركبة وتصنيف شدتها لتسريع المراجعة البشرية من قبل خبراء GAM.',
      },
      source: {
        fr: 'Architecture IA Impact GAM — Passerelle privée & Feuille de route CNN',
        en: 'Impact GAM AI Architecture — Privacy Gateway & CNN Roadmap',
        ar: 'هندسة الذكاء الاصطناعي لـ Impact GAM — البوابة الخاصة وخارطة طريق CNN',
      },
    },
    {
      keywords: [
        'donnee', 'loi', '18-07', '25-11', 'confidentialite', 'securite', 'rgpd', 'vie privee',
        'privacy', 'data', 'security', 'law', 'rls', 'isolation', 'protection',
        'بيانات', 'خصوصيه', 'امان', 'حمايه', 'قانون', 'سريه',
      ],
      answer: {
        fr: 'Impact GAM applique un cloisonnement strict par compte (Row Level Security), un lien exclusif par police, un stockage privé à URL signées temporaires et le masquage automatique des identifiants avant tout traitement IA, conformément aux lois algériennes 18-07 et 25-11.',
        en: 'Impact GAM enforces strict per-account Row Level Security (RLS), exclusive policy ownership, private temporary signed-URL document storage, and automatic PII redaction before AI processing, aligned with Algerian Laws 18-07 and 25-11.',
        ar: 'يطبق Impact GAM عزلاً صارماً للبيانات لكل حساب (RLS)، وربطاً حصرياً لكل عقد، وتخزيناً خاصاً للوثائق بروابط مؤقتة، وإخفاءً تلقائياً للبيانات الشخصية قبل أي معالجة بالذكاء الاصطناعي، بما يتماشى مع القانونين الجزائريين 18-07 و25-11.',
      },
      source: {
        fr: 'Politique de sécurité & confidentialité Impact GAM',
        en: 'Impact GAM Security & Privacy Policy',
        ar: 'سياسة الأمان وحماية الخصوصية لـ Impact GAM',
      },
    },
  ]

  // Safety guardrail: never approve payouts/claims or answer non-insurance price queries autonomously
  const asksForBindingDecision = [
    'approuv', 'valider mon indemnisation', 'rembourser', 'payer mon sinistre', 'indemniser',
    'approve my claim', 'approve my payout', 'claim payout', 'reimburse me', 'pay my claim',
    'الموافقه علي تعويض', 'تعويض بقيمه', 'صرف تعويض', 'اعتماد التعويض',
  ].some((kw) => q.includes(normalizeForMatch(kw)))

  const hasInsuranceContext = [
    'assur', 'gam', 'contrat', 'police', 'sinistre', 'devis', 'pack', 'formule', 'auto', 'habitation', 'voyage', 'vehicule', 'agence', 'reclamation', 'garantie', 'couverture', 'prime', 'vidange', 'pneu', 'controle technique', 'depannage', 'urgence', 'constat', 'permis', 'carte grise', 'pre-declaration', 'predeclaration', 'renouvel', 'ticket', 'loi', 'donnee',
    'insur', 'policy', 'contract', 'claim', 'quote', 'package', 'vehicle', 'car', 'home', 'travel', 'agency', 'complaint', 'coverage', 'premium', 'accident', 'renew', 'oil', 'tire', 'tyre', 'inspection', 'logbook', 'roadside', 'towing', 'emergency', 'document', 'upload', 'ticket', 'privacy', 'data', 'ai',
    'تامين', 'عقد', 'عقود', 'حادث', 'حوادث', 'تصريح', 'عرض', 'باقه', 'سياره', 'مركبه', 'سكن', 'سفر', 'وكاله', 'شكوي', 'ضمان', 'قسط', 'تجديد', 'وثيق', 'وثائق', 'مساعده', 'طوارئ', 'ذكاء', 'بيانات', 'قانون', 'زيت', 'صيانه', 'مراقبه', 'ارقام', 'نجده', 'رخصه', 'بطاقه', 'تذكره',
  ].some((kw) => q.includes(normalizeForMatch(kw)))

  const matched =
    asksForBindingDecision || !hasInsuranceContext
      ? []
      : knowledgeRules.filter((rule) =>
          rule.keywords.some((kw) => q.includes(normalizeForMatch(kw)))
        )

  if (matched.length === 0) {
    return {
      answer: pick(
        {
          fr: 'Je ne dispose pas d’une réponse officielle validée dans la documentation GAM pour cette question spécifique. Je ne peux pas inventer de tarif, de garantie contractuelle ni décider de la prise en charge d’un sinistre. Je vous invite à ouvrir un ticket dans « Réclamations » ou à contacter votre agence GAM.',
          en: 'I do not have an officially validated GAM answer for this specific question. I cannot invent tariffs, contractual guarantees, or claim decisions. Please open a ticket in "Complaints" or contact your GAM agency directly.',
          ar: 'لا تتوفر لدي إجابة رسمية معتمدة من وثائق GAM لهذا السؤال المحدد. لا يمكنني افتراض تسعيرة أو ضمان عقدي أو اتخاذ قرار بشأن تعويض حادث. يرجى فتح تذكرة في قسم "الشكاوى" أو التواصل مباشرة مع وكالتك لدى GAM.',
        },
        locale
      ),
      sources: [
        pick(
          {
            fr: 'Règle de prudence — Escalade vers un conseiller GAM',
            en: 'Safety Policy — Escalation to GAM Advisor',
            ar: 'قاعدة الحذر — الإحالة إلى مستشار GAM',
          },
          locale
        ),
      ],
      redactedPrompt: redactedText,
      redactionsCount,
      detectedTypes,
      escalationSuggested: true,
      locale,
    }
  }

  return {
    answer: matched.map((m) => pick(m.answer, locale)).join('\n\n'),
    sources: matched.map((m) => pick(m.source, locale)),
    redactedPrompt: redactedText,
    redactionsCount,
    detectedTypes,
    escalationSuggested: false,
    locale,
  }
}
