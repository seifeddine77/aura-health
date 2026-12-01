export type TcmElement = 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';

export interface MeridianWindow {
  id: string;
  organ: string;
  timeRange: string;
  shortRange: string;
  startHour: number; // 0-23
  endHour: number; // 1-24 (1 for 23-01 wrap)
  element: TcmElement;
  polarity: 'Yin' | 'Yang';
  elementColor: string;
  elementBg: string;
  elementBorder: string;
  headline: string;
  modernPhysiology: string;
  tcmEnergetics: string;
  supportiveAction: string;
  avoidAction: string;
  acupoint: string;
  emotionFocus: string;
  inquiryPrompt: string;
  elementLabel?: string;
}

export const ELEMENT_STYLES: Record<TcmElement, { color: string; bg: string; border: string }> = {
  Wood: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  Fire: { color: '#E11D48', bg: '#FFF1F2', border: '#FECDD3' },
  Earth: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  Metal: { color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
  Water: { color: '#0284C7', bg: '#F0F9FF', border: '#BAE6FD' },
};

// Ordered chronologically starting from midnight cycle (Gallbladder 23-01 around 12 o'clock top of clock)
export const TCM_ORGAN_CLOCK: MeridianWindow[] = [
  {
    id: 'gallbladder',
    organ: 'Gallbladder',
    timeRange: '11:00 PM – 1:00 AM',
    shortRange: '23–01',
    startHour: 23,
    endHour: 1,
    element: 'Wood',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Wood,
    elementBg: ELEMENT_STYLES.Wood.bg,
    elementBorder: ELEMENT_STYLES.Wood.border,
    elementColor: ELEMENT_STYLES.Wood.color,
    headline: 'Cellular Repair & Bile Acid Recycling',
    modernPhysiology:
      'Deep non-REM slow-wave sleep initiates pituitary growth hormone pulses, cellular membrane turnover, and gallbladder bile salt concentration for next-day fat digestion.',
    tcmEnergetics:
      'The Yang pivot between Yin night and Yang dawn (Shaoyang). Being asleep before 11 PM anchors courage, decisive judgment, and smooth tendinous elasticity.',
    supportiveAction: 'Unplug screens by 10:15 PM, keep room cool (18–19°C), and aim for sleep onset before 11 PM.',
    avoidAction: 'Late-night heavy fried meals, stimulating work decisions, or bright LED blue light.',
    acupoint: 'GB-34 (Yanglingquan) — Knee lateral tendon master point',
    emotionFocus: 'Decision-making & calm courage',
    inquiryPrompt: 'How does going to sleep before 11 PM affect the Gallbladder meridian, growth hormone repair, and digestion?',
  },
  {
    id: 'liver',
    organ: 'Liver',
    timeRange: '1:00 AM – 3:00 AM',
    shortRange: '01–03',
    startHour: 1,
    endHour: 3,
    element: 'Wood',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Wood,
    elementBg: ELEMENT_STYLES.Wood.bg,
    elementBorder: ELEMENT_STYLES.Wood.border,
    elementColor: ELEMENT_STYLES.Wood.color,
    headline: 'Phase I/II Detoxification & Nocturnal Glucose Balance',
    modernPhysiology:
      'Hepatic cytochrome P450 conjugation peaks while glycogen buffers nocturnal blood sugar. Glycogen drops trigger epinephrine/cortisol spikes and abrupt 3 AM waking.',
    tcmEnergetics:
      'Liver Blood returns inward to cleanse vessels and settle the Hun (ethereal soul). Constrained Liver Qi or Liver Fire manifests as 1–3 AM tossing or vivid racing thoughts.',
    supportiveAction: 'Eat balanced evening protein + fiber dinner and practice slow exhale nasal breathing if awake.',
    avoidAction: 'Alcohol, refined late-night sugars, or suppressing stress unresolved before bedtime.',
    acupoint: 'LR-3 (Taichong) — Top of foot between 1st & 2nd metatarsal',
    emotionFocus: 'Releasing frustration & smooth Qi flow',
    inquiryPrompt: 'Why do people wake up between 1am and 3am during the Liver meridian window, and how do cortisol and Liver Qi explain it?',
  },
  {
    id: 'lung',
    organ: 'Lung',
    timeRange: '3:00 AM – 5:00 AM',
    shortRange: '03–05',
    startHour: 3,
    endHour: 5,
    element: 'Metal',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Metal,
    elementBg: ELEMENT_STYLES.Metal.bg,
    elementBorder: ELEMENT_STYLES.Metal.border,
    elementColor: ELEMENT_STYLES.Metal.color,
    headline: 'Oxygenation, Mucociliary Clearance & Dawn Shift',
    modernPhysiology:
      'Core body temperature reaches its nadir while melatonin fades. Bronchial clearance accelerates in preparation for dawn respiratory demand.',
    tcmEnergetics:
      'The Lung (Fei) governs Qi respiration and distributes Wei Qi (defensive immunity) outward. Early dawn waking with chest heaviness often calls for gentle breathwork.',
    supportiveAction: 'Ensure clean bedroom humidity, practice slow belly breathing upon dawn waking, keep shoulders warm.',
    avoidAction: 'Dry bedroom air, mouth-breathing, or cold stagnant dawn drafts.',
    acupoint: 'LU-9 (Taiyuan) — Radial wrist pulse crease',
    emotionFocus: 'Letting go, clarity & grief release',
    inquiryPrompt: 'What is the role of the Lung meridian between 3am and 5am for immune Wei Qi and morning oxygenation?',
  },
  {
    id: 'large-intestine',
    organ: 'Large Intestine',
    timeRange: '5:00 AM – 7:00 AM',
    shortRange: '05–07',
    startHour: 5,
    endHour: 7,
    element: 'Metal',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Metal,
    elementBg: ELEMENT_STYLES.Metal.bg,
    elementBorder: ELEMENT_STYLES.Metal.border,
    elementColor: ELEMENT_STYLES.Metal.color,
    headline: 'Cortisol Awakening Response & Peristalsis',
    modernPhysiology:
      'Natural Cortisol Awakening Response (CAR) elevates alertness by 50–75% alongside migrating motor complex waves activating morning colon motility.',
    tcmEnergetics:
      'Yang energy rises to discharge metabolic waste ("Out with the old"). Warm hydration triggers smooth elimination before taking in fresh nourishment.',
    supportiveAction: 'Drink warm water with trace minerals or lemon upon waking, step into dawn sunlight for 10 minutes.',
    avoidAction: 'Ice-cold beverages first thing or delaying hydration with immediate fasting espresso.',
    acupoint: 'LI-4 (Hegu) — Dorsal hand web between thumb and index',
    emotionFocus: 'Emotional release & lightness',
    inquiryPrompt: 'How do morning hydration and the Large Intestine 5am-7am meridian support cortisol balance and bowel regularity?',
  },
  {
    id: 'stomach',
    organ: 'Stomach',
    timeRange: '7:00 AM – 9:00 AM',
    shortRange: '07–09',
    startHour: 7,
    endHour: 9,
    element: 'Earth',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Earth,
    elementBg: ELEMENT_STYLES.Earth.bg,
    elementBorder: ELEMENT_STYLES.Earth.border,
    elementColor: ELEMENT_STYLES.Earth.color,
    headline: 'Peak Gastric Acid & Insulin Sensitivity',
    modernPhysiology:
      'Digestive parietal cell HCl output and morning skeletal muscle insulin sensitivity are at their highest diurnal point—ideal for protein & micronutrient assimilation.',
    tcmEnergetics:
      'The Stomach is the "Sea of Grain and Water," requiring warmth (37°C) to rot and ripen food cleanly without depleting Spleen Yang.',
    supportiveAction: 'Eat a warm, nutrient-dense, high-protein breakfast (eggs, warm oats, bone broth, steamed greens).',
    avoidAction: 'Iced smoothies, skipping breakfast under high stress, or rushing meals standing up.',
    acupoint: 'ST-36 (Zusanli) — Four finger-widths below lateral kneecap',
    emotionFocus: 'Grounded nourishment & calm focus',
    inquiryPrompt: 'Why is 7am to 9am the optimal Stomach meridian window for a warm breakfast and steady metabolic energy?',
  },
  {
    id: 'spleen',
    organ: 'Spleen',
    timeRange: '9:00 AM – 11:00 AM',
    shortRange: '09–11',
    startHour: 9,
    endHour: 11,
    element: 'Earth',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Earth,
    elementBg: ELEMENT_STYLES.Earth.bg,
    elementBorder: ELEMENT_STYLES.Earth.border,
    elementColor: ELEMENT_STYLES.Earth.color,
    headline: 'Nutrient Transformation & Peak Executive Focus',
    modernPhysiology:
      'Pancreatic enzymes convert breakfast substrates into steady ATP while prefrontal norepinephrine and core alertness peak for analytical cognition.',
    tcmEnergetics:
      'Spleen Qi transforms digested nutrients into pure Blood and Qi while raising clear Yang to the brain. Overthinking (Si) during this window weakens Spleen Qi.',
    supportiveAction: 'Tackle deep analytical work, sip warm ginger or green tea, take micro posture breaks every 50 min.',
    avoidAction: 'Excessive refined sugar snacking or chronic anxious rumination.',
    acupoint: 'SP-6 (Sanyinjiao) — Inner lower leg, 3 inches above ankle bone',
    emotionFocus: 'Clear intellect vs overthinking',
    inquiryPrompt: 'How does the 9am-11am Spleen meridian affect post-breakfast energy, brain fog, and Spleen Qi transformation?',
  },
  {
    id: 'heart',
    organ: 'Heart',
    timeRange: '11:00 AM – 1:00 PM',
    shortRange: '11–13',
    startHour: 11,
    endHour: 13,
    element: 'Fire',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Fire,
    elementBg: ELEMENT_STYLES.Fire.bg,
    elementBorder: ELEMENT_STYLES.Fire.border,
    elementColor: ELEMENT_STYLES.Fire.color,
    headline: 'Vascular Peak & Autonomic Social Balance',
    modernPhysiology:
      'Blood circulation and myocardial pumping efficiency reach midday maximum. Heart rate variability (HRV) thrives when meals are enjoyed calmly in social harmony.',
    tcmEnergetics:
      'The Heart (Xin) houses the Shen (mind-spirit) and marks maximum Yang transitioning gently toward afternoon Yin restoration.',
    supportiveAction: 'Enjoy a colorful warm midday lunch away from screens and enjoy a 10-minute outdoor sunlight walk.',
    avoidAction: 'Aggressive midday meetings during lunch, excessive caffeine stacking, or extreme midday overheating.',
    acupoint: 'HT-7 (Shenmen) — Inner wrist crease pinky side',
    emotionFocus: 'Joy, warmth & settled Shen',
    inquiryPrompt: 'How does honoring the 11am-1pm Heart meridian midday lunch window support HRV and Shen calmness?',
  },
  {
    id: 'small-intestine',
    organ: 'Small Intestine',
    timeRange: '1:00 PM – 3:00 PM',
    shortRange: '13–15',
    startHour: 13,
    endHour: 15,
    element: 'Fire',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Fire,
    elementBg: ELEMENT_STYLES.Fire.bg,
    elementBorder: ELEMENT_STYLES.Fire.border,
    elementColor: ELEMENT_STYLES.Fire.color,
    headline: 'Enterocyte Absorption & Postprandial Sorting',
    modernPhysiology:
      'Intestinal villi absorb amino acids, iron, and fat-soluble vitamins (D, K2). Natural post-lunch parasympathetic tone softens alertness briefly.',
    tcmEnergetics:
      'Known for "Separating the Pure from the Turbid" physically and mentally—ideal for organizing tasks and hydrating as midday digestive heat rises.',
    supportiveAction: 'Hydrate evenly with room-temperature water, take a brief 10-minute walk to stabilize post-meal glucose.',
    avoidAction: 'Heavy refined desserts or chugging cold iced coffee that stalls digestive absorption.',
    acupoint: 'SI-3 (Houxi) — Outer ulnar edge of hand crease',
    emotionFocus: 'Mental discernment & clarity',
    inquiryPrompt: 'Why do post-meal bloating and afternoon energy crashes peak between 1pm and 3pm during the Small Intestine window?',
  },
  {
    id: 'bladder',
    organ: 'Bladder',
    timeRange: '3:00 PM – 5:00 PM',
    shortRange: '15–17',
    startHour: 15,
    endHour: 17,
    element: 'Water',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Water,
    elementBg: ELEMENT_STYLES.Water.bg,
    elementBorder: ELEMENT_STYLES.Water.border,
    elementColor: ELEMENT_STYLES.Water.color,
    headline: 'Renal Osmoregulation & Second Wind Vitality',
    modernPhysiology:
      'Glycogen mobilization and neuromuscular reaction times hit a late-afternoon physiological peak while renal electrolyte filtration clears metabolic byproducts.',
    tcmEnergetics:
      'The longest meridian along the spine (Taiyang Back-Shu channel). Afternoon energy slumps at 4 PM often signal intracellular dehydration rather than caffeine deficit.',
    supportiveAction: 'Replenish trace electrolytes or herbal tea (peppermint, ginger), do spinal mobility stretches or exercise.',
    avoidAction: 'Late-afternoon caffeine after 3 PM (disrupts adenosine sleep pressure) or ultra-salty processed snacks.',
    acupoint: 'BL-23 (Shenshu) — Lower lumbar back warmth point',
    emotionFocus: 'Steadfast resilience & hydration',
    inquiryPrompt: 'Why does a 4pm energy dip relate to dehydration and the Bladder meridian rather than needing more caffeine?',
  },
  {
    id: 'kidney',
    organ: 'Kidney',
    timeRange: '5:00 PM – 7:00 PM',
    shortRange: '17–19',
    startHour: 17,
    endHour: 19,
    element: 'Water',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Water,
    elementBg: ELEMENT_STYLES.Water.bg,
    elementBorder: ELEMENT_STYLES.Water.border,
    elementColor: ELEMENT_STYLES.Water.color,
    headline: 'Adrenal Shift & Constitutional Essence Storage',
    modernPhysiology:
      'Evening cortisol declines cleanly toward basal trough as blood pressure and renal filtration shift into parasympathetic recovery.',
    tcmEnergetics:
      'Kidneys store Jing (deep congenital vitality, bones, adrenals, thyroid warmth). Gentle restorative eating replenishes reserves rather than overtaxing late-day energy.',
    supportiveAction: 'Have a moderate, mineral-rich warm dinner around 6:30 PM (cooked vegetables, clean protein, sea salt).',
    avoidAction: 'Exhausting late high-intensity stress spikes or eating massive late dinners past 9 PM.',
    acupoint: 'KD-3 (Taixi) — Hollow behind inner ankle bone',
    emotionFocus: 'Calm stillness & adrenal trust',
    inquiryPrompt: 'How do adrenal restoration and Kidney Essence (Jing) work together during the 5pm to 7pm evening window?',
  },
  {
    id: 'pericardium',
    organ: 'Pericardium',
    timeRange: '7:00 PM – 9:00 PM',
    shortRange: '19–21',
    startHour: 19,
    endHour: 21,
    element: 'Fire',
    polarity: 'Yin',
    ...ELEMENT_STYLES.Fire,
    elementBg: ELEMENT_STYLES.Fire.bg,
    elementBorder: ELEMENT_STYLES.Fire.border,
    elementColor: ELEMENT_STYLES.Fire.color,
    headline: 'Parasympathetic Vagal Downshift',
    modernPhysiology:
      'Dim-light melatonin onset (DLMO) begins around 8–9 PM if blue wavelength exposure drops, elevating vagal acetylcholine signaling for recovery.',
    tcmEnergetics:
      'The Heart Protector shields the Shen from emotional strain. Evening warmth, reading, gentle stretching, and close connection quiet hypervigilance.',
    supportiveAction: 'Switch home lights to warm amber tones, enjoy chamomile/jujube tea, unwind with calm reading.',
    avoidAction: 'Doomscrolling, heated work emails, or heavy late-night snacking.',
    acupoint: 'PC-6 (Neiguan) — Three finger-widths below inner wrist crease',
    emotionFocus: 'Emotional safety & parasympathetic calm',
    inquiryPrompt: 'How does stimulating PC-6 and dimming lights during the 7pm-9pm Pericardium window promote deep sleep?',
  },
  {
    id: 'san-jiao',
    organ: 'Triple Burner (San Jiao)',
    timeRange: '9:00 PM – 11:00 PM',
    shortRange: '21–23',
    startHour: 21,
    endHour: 23,
    element: 'Fire',
    polarity: 'Yang',
    ...ELEMENT_STYLES.Fire,
    elementBg: ELEMENT_STYLES.Fire.bg,
    elementBorder: ELEMENT_STYLES.Fire.border,
    elementColor: ELEMENT_STYLES.Fire.color,
    headline: 'Neuro-Endocrine Balance & Thermoregulation Drop',
    modernPhysiology:
      'Endocrine glands calibrate overnight repair signals; core body temperature drops by ~1°C while peripheral blood flow warms hands and feet to initiate sleep.',
    tcmEnergetics:
      'San Jiao harmonizes upper, middle, and lower fluid channels along with hormonal endocrine balance. Warm foot soaks draw downward tension away from the head.',
    supportiveAction: 'Take a warm Epsom-salt/ginger foot bath, keep room dark & cool, transition into bed before 10:45 PM.',
    avoidAction: 'Midnight screen brightness, cold feet without socks, or urgent mental troubleshooting.',
    acupoint: 'SJ-5 (Waiguan) — Outer forearm two inches above wrist',
    emotionFocus: 'Integration, peace & surrender to rest',
    inquiryPrompt: 'How do evening core temperature drop, melatonin release, and the San Jiao 9pm-11pm window optimize hormonal balance?',
  },
];

export interface ActiveMeridianInfo {
  current: MeridianWindow;
  currentIndex: number;
  next: MeridianWindow;
  minutesRemaining: number;
  progressPercent: number;
  formattedTime: string;
}

type MeridianLocaleFields = Partial<
  Pick<
    MeridianWindow,
    | 'organ'
    | 'timeRange'
    | 'headline'
    | 'modernPhysiology'
    | 'tcmEnergetics'
    | 'supportiveAction'
    | 'avoidAction'
    | 'acupoint'
    | 'emotionFocus'
    | 'inquiryPrompt'
  >
> & { elementLabel?: string };

const ELEMENT_LABELS: Record<string, Record<TcmElement, string>> = {
  en: { Wood: 'Wood', Fire: 'Fire', Earth: 'Earth', Metal: 'Metal', Water: 'Water' },
  fr: { Wood: 'Bois', Fire: 'Feu', Earth: 'Terre', Metal: 'Métal', Water: 'Eau' },
  ar: { Wood: 'خشب', Fire: 'نار', Earth: 'أرض', Metal: 'معدن', Water: 'ماء' },
};

const MERIDIAN_I18N: Record<'fr' | 'ar', Record<string, MeridianLocaleFields>> = {
  fr: {
    gallbladder: {
      organ: 'Vésicule biliaire',
      timeRange: '23h00 – 01h00',
      headline: 'Réparation cellulaire & Recyclage biliaire',
      modernPhysiology:
        'Le sommeil profond lent déclenche les pics d\'hormone de croissance hypophysaire, le renouvellement cellulaire et la concentration des sels biliaires.',
      tcmEnergetics:
        'Pivot Yang entre le Yin nocturne et le Yang de l\'aube (Shaoyang). S\'endormir avant 23h ancre la clarté décisionnelle et la souplesse tendineuse.',
      supportiveAction: 'Éteignez les écrans à 22h15, gardez la chambre fraîche (18–19 °C) et couchez-vous avant 23h.',
      avoidAction: 'Repas frits tardifs, décisions stressantes ou lumière bleue vive.',
      acupoint: 'VB-34 (Yanglingquan) — Point maître des tendons (face externe du genou)',
      emotionFocus: 'Courage serein & prise de décision',
      inquiryPrompt: 'Comment s\'endormir avant 23h influence-t-il le méridien de la Vésicule biliaire, l\'hormone de croissance et la digestion ?',
    },
    liver: {
      organ: 'Foie',
      timeRange: '01h00 – 03h00',
      headline: 'Détoxification hépatique & Équilibre glycémique nocturne',
      modernPhysiology:
        'Les phases I/II hépatiques atteignent leur pic pendant que le glycogène stabilise la glycémie. Une baisse brutale déclenche adrénaline/cortisol et réveil à 3h.',
      tcmEnergetics:
        'Le Sang du Foie retourne en profondeur pour régénérer les vaisseaux et apaiser le Hun. Un Qi du Foie bloqué provoque des réveils entre 1h et 3h.',
      supportiveAction: 'Dîner équilibré (protéines + fibres) et respiration nasale lente à l\'expiration prolongée.',
      avoidAction: 'Alcool, sucres raffinés tardifs ou tensions émotionnelles non relâchées.',
      acupoint: 'F-3 (Taichong) — Dessus du pied entre le 1er et 2e métatarsien',
      emotionFocus: 'Fluidité du Qi & apaisement de la frustration',
      inquiryPrompt: 'Pourquoi se réveille-t-on entre 1h et 3h du matin (méridien du Foie) selon le cortisol et le Qi du Foie ?',
    },
    lung: {
      organ: 'Poumon',
      timeRange: '03h00 – 05h00',
      headline: 'Oxygénation, Clairance mucociliaire & Éveil du souffle',
      modernPhysiology:
        'La température corporelle atteint son minimum tandis que la mélatonine décroît. La clairance bronchique prépare l\'oxygénation matinale.',
      tcmEnergetics:
        'Le Poumon gouverne le Qi respiratoire et distribue le Wei Qi (immunité protectrice). Un réveil précoce appelle une respiration diaphragmatique douce.',
      supportiveAction: 'Air ambiant sain, respiration ventrale calme à l\'aube et épaules couvertes.',
      avoidAction: 'Air trop sec, respiration buccale ou courants d\'air froids.',
      acupoint: 'P-9 (Taiyuan) — Pli radial du poignet',
      emotionFocus: 'Lâcher-prise, clarté & respiration ample',
      inquiryPrompt: 'Quel est le rôle du méridien du Poumon (3h–5h) pour l\'immunité Wei Qi et l\'oxygénation ?',
    },
    'large-intestine': {
      organ: 'Gros intestin',
      timeRange: '05h00 – 07h00',
      headline: 'Réponse d\'éveil au cortisol & Péristaltisme',
      modernPhysiology:
        'Le pic naturel du cortisol matinal augmente la vigilance pendant que les contractions coliques activent l\'élimination.',
      tcmEnergetics:
        'Le Yang s\'élève pour évacuer les déchets métaboliques avant d\'accueillir les nouveaux nutriments. L\'hydratation tiède facilite un transit fluide.',
      supportiveAction: 'Eau tiède légèrement citronnée au réveil et 10 min de lumière naturelle matinale.',
      avoidAction: 'Boissons glacées à jeun ou café noir sans hydratation préalable.',
      acupoint: 'GI-4 (Hegu) — Creux dorsal entre le pouce et l\'index',
      emotionFocus: 'Libération émotionnelle & légèreté',
      inquiryPrompt: 'Comment l\'hydratation tiède et le méridien du Gros intestin (5h–7h) soutiennent-ils le cortisol et le transit ?',
    },
    stomach: {
      organ: 'Estomac',
      timeRange: '07h00 – 09h00',
      headline: 'Pic d\'acidité gastrique & Sensibilité à l\'insuline',
      modernPhysiology:
        'La sécrétion gastrique et la sensibilité musculaire à l\'insuline sont optimales le matin pour assimiler protéines et micronutriments.',
      tcmEnergetics:
        'L\'Estomac est la « Mer des Céréales et des Eaux » : il a besoin de chaleur (37 °C) pour digérer sans épuiser le Yang de la Rate.',
      supportiveAction: 'Petit-déjeuner chaud riche en protéines et nutriments (œufs, avoine tiède, bouillon).',
      avoidAction: 'Smoothies glacés, jeûne stressant ou repas avalé debout en urgence.',
      acupoint: 'E-36 (Zusanli) — Quatre doigts sous la rotule côté externe',
      emotionFocus: 'Ancrage nourrissant & concentration calme',
      inquiryPrompt: 'Pourquoi 7h–9h (méridien de l\'Estomac) est-il idéal pour un petit-déjeuner chaud et une énergie stable ?',
    },
    spleen: {
      organ: 'Rate',
      timeRange: '09h00 – 11h00',
      headline: 'Transformation nutritionnelle & Focus cognitif',
      modernPhysiology:
        'Les enzymes pancréatiques transforment les substrats en ATP tandis que la noradrénaline préfrontale soutient la cognition analytique.',
      tcmEnergetics:
        'Le Qi de la Rate extrait l\'essence des aliments vers le Sang et élève le Yang clair vers l\'esprit. Les ruminations excessives affaiblissent la Rate.',
      supportiveAction: 'Travail analytique de fond, infusion tiède gingembre ou thé vert, pauses posturales.',
      avoidAction: 'Sucres rapides isolés ou rumination anxieuse prolongée.',
      acupoint: 'Rt-6 (Sanyinjiao) — Face interne de la jambe, 4 doigts au-dessus de la malléole',
      emotionFocus: 'Clarté d\'esprit sans surmenage mental',
      inquiryPrompt: 'Comment le méridien de la Rate (9h–11h) influence-t-il l\'énergie post-petit-déjeuner et le brouillard mental ?',
    },
    heart: {
      organ: 'Cœur',
      timeRange: '11h00 – 13h00',
      headline: 'Pic vasculaire & Équilibre vagal de midi',
      modernPhysiology:
        'Le débit circulatoire est maximal à midi ; la variabilité cardiaque (VFC) profite d\'un déjeuner calme en lien social serein.',
      tcmEnergetics:
        'Le Cœur abrite le Shen (esprit-conscience) et marque l\'apogée du Yang avant sa transition douce vers le Yin.',
      supportiveAction: 'Déjeuner chaud et coloré loin des écrans, suivi de 10 minutes de marche à la lumière du jour.',
      avoidAction: 'Réunions conflictuelles pendant le repas ou cumul excessif de caféine.',
      acupoint: 'C-7 (Shenmen) — Pli interne du poignet côté auriculaire',
      emotionFocus: 'Joie sereine, chaleur & Shen apaisé',
      inquiryPrompt: 'Comment respecter la pause du Cœur (11h–13h) améliore-t-il la variabilité cardiaque et le calme du Shen ?',
    },
    'small-intestine': {
      organ: 'Intestin grêle',
      timeRange: '13h00 – 15h00',
      headline: 'Absorption entérocytaire & Tri post-prandial',
      modernPhysiology:
        'Les villosités intestinales assimilent acides aminés, fer et vitamines liposolubles (D, K2) sous l\'effet du tonus parasympathique.',
      tcmEnergetics:
        'Chargé de « Séparer le Pur de l\'Impur » sur les plans digestif et mental. Idéal pour trier les tâches et s\'hydrater.',
      supportiveAction: 'Eau à température ambiante, courte marche de 10 minutes pour lisser la glycémie post-repas.',
      avoidAction: 'Desserts sucrés lourds ou café glacé qui ralentit l\'absorption digestive.',
      acupoint: 'IG-3 (Houxi) — Bord externe de la main sur le pli',
      emotionFocus: 'Discernement mental & clarté',
      inquiryPrompt: 'Pourquoi les ballonnements et coups de fatigue surviennent-ils entre 13h et 15h (Intestin grêle) ?',
    },
    bladder: {
      organ: 'Vessie',
      timeRange: '15h00 – 17h00',
      headline: 'Osmorégulation rénale & Second souffle',
      modernPhysiology:
        'La mobilisation du glycogène et la réactivité neuromusculaire atteignent un second pic tandis que l\'élimination hydrique se régule.',
      tcmEnergetics:
        'Le plus long méridien le long du dos (Taiyang). La baisse de régime de 16h traduit souvent une déshydratation cellulaire plutôt qu\'un manque de café.',
      supportiveAction: 'Réhydratation minérale ou tisane (menthe, gingembre), mobilité vertébrale ou exercice physique.',
      avoidAction: 'Caféine après 15h (perturbe l\'adénosine du sommeil) ou snacks ultra-salés.',
      acupoint: 'V-23 (Shenshu) — Zone lombaire chaleureuse de soutien',
      emotionFocus: 'Endurance calme & hydratation',
      inquiryPrompt: 'Pourquoi le coup de fatigue de 16h est-il lié à l\'hydratation et au méridien de la Vessie plutôt qu\'à un besoin de café ?',
    },
    kidney: {
      organ: 'Rein',
      timeRange: '17h00 – 19h00',
      headline: 'Bascule surrénalienne & Mise en réserve du Jing',
      modernPhysiology:
        'Le cortisol vespéral redescend vers son niveau basal tandis que la pression artérielle entre en phase de récupération parasympathique.',
      tcmEnergetics:
        'Les Reins conservent le Jing (vitalité profonde, os, surrénales, chaleur thyroïdienne). Un dîner modéré reconstitue les réserves.',
      supportiveAction: 'Dîner chaud minéralisé vers 18h30 (légumes cuits, protéines digestes, bouillon).',
      avoidAction: 'Stress intense tardif ou dîner copieux après 21h.',
      acupoint: 'R-3 (Taixi) — Creux entre la malléole interne et le tendon d\'Achille',
      emotionFocus: 'Quiétude profonde & confiance intérieure',
      inquiryPrompt: 'Comment la récupération surrénalienne et le Jing des Reins interagissent-ils entre 17h et 19h ?',
    },
    pericardium: {
      organ: 'Péricarde',
      timeRange: '19h00 – 21h00',
      headline: 'Descente vagale parasympathique',
      modernPhysiology:
        'La sécrétion de mélatonine (DLMO) démarre vers 20h–21h si la lumière bleue baisse, activant le nerf vague et la détente.',
      tcmEnergetics:
        'Le Maître du Cœur protège le Shen des surcharges émotionnelles. Chaleur douce, lecture et lien bienveillant apaisent la vigilance.',
      supportiveAction: 'Éclairage chaud tamisé, tisane camomille ou jujube, lecture ou étirements lents.',
      avoidAction: 'Écrans stimulants, e-mails tendus ou grignotage tardif.',
      acupoint: 'MC-6 (Neiguan) — Trois doigts sous le pli interne du poignet',
      emotionFocus: 'Sécurité affective & calme vagal',
      inquiryPrompt: 'Comment stimuler MC-6 et tamiser la lumière entre 19h et 21h favorise-t-il un sommeil réparateur ?',
    },
    'san-jiao': {
      organ: 'Triple Réchauffeur (San Jiao)',
      timeRange: '21h00 – 23h00',
      headline: 'Équilibre neuro-endocrinien & Baisse thermique',
      modernPhysiology:
        'Le système endocrinien calibre la réparation nocturne ; la température centrale baisse d\'environ 1 °C tandis que mains et pieds se réchauffent.',
      tcmEnergetics:
        'Le San Jiao harmonise les trois foyers (respiratoire, digestif, rénal-pelvien). Un bain de pieds chaud fait descendre l\'agitation mentale.',
      supportiveAction: 'Bain de pieds tiède au gingembre/magnésium, chambre sombre et fraîche avant 22h45.',
      avoidAction: 'Lumière bleue tardive, pieds glacés ou résolution de problèmes urgents.',
      acupoint: 'TR-5 (Waiguan) — Face externe de l\'avant-bras, deux doigts au-dessus du poignet',
      emotionFocus: 'Intégration paisible & abandon au repos',
      inquiryPrompt: 'Comment la baisse thermique nocturne et le méridien San Jiao (21h–23h) optimisent-ils l\'équilibre hormonal ?',
    },
  },
  ar: {
    gallbladder: {
      organ: 'المرارة',
      timeRange: '11:00 م – 1:00 ص',
      headline: 'ترميم الخلايا وإعادة تدوير العصارة الصفراوية',
      modernPhysiology:
        'يطلق النوم العميق نبضات هرمون النمو وتجديد الأغشية الخلوية وتركيز أملاح المرارة لهضم الدهون في اليوم التالي.',
      tcmEnergetics:
        'محور التحول بين يين الليل ويانغ الفجر. النوم قبل الساعة 11 مساءً يثبت الحزم الذهني ومرونة الأوتار.',
      supportiveAction: 'أغلق الشاشات الساعة 10:15 م، وحافظ على برودة الغرفة (18-19°م) ونم قبل 11 م.',
      avoidAction: 'الوجبات المقلية المتأخرة، القرارات المجهدة، أو الضوء الأزرق الساطع.',
      acupoint: 'GB-34 (يانغلينغتشيوان) — النقطة الرئيسية للأوتار على الجانب الخارجي للركبة',
      emotionFocus: 'الشجاعة الهادئة واتخاذ القرار',
      inquiryPrompt: 'كيف يؤثر النوم قبل 11 مساءً على مسار المرارة وهرمون النمو والهضم؟',
    },
    liver: {
      organ: 'الكبد',
      timeRange: '1:00 ص – 3:00 ص',
      headline: 'تنقية الكبد واستقرار سكر الدم الليلي',
      modernPhysiology:
        'تبلغ إنزيمات الكبد ذروتها لتنقية السموم بينما يوازن الغليكوجين سكر الدم. هبوطه يرفع الأدرينالين والكورتيزول مسبباً الاستيقاظ 3 ص.',
      tcmEnergetics:
        'يعود دم الكبد للداخل لتجديد الأوعية وتهدئة الروح (Hun). احتقان طاقة الكبد يظهر كأرق متكرر بين 1 و3 صباحاً.',
      supportiveAction: 'عشاء متوازن بالبروتين والألياف وتنفس أنفي بطيء مع إطالة الزفير عند الاستيقاظ.',
      avoidAction: 'السكريات المكررة المتأخرة أو كبت التوتر قبل النوم.',
      acupoint: 'LR-3 (تايتشونغ) — أعلى القدم بين مشط الإصبع الأول والثاني',
      emotionFocus: 'تحرير الاحتقان وانسيابية الطاقة',
      inquiryPrompt: 'لماذا يستيقظ البعض بين 1 و3 صباحاً (مسار الكبد) وعلاقة ذلك بالكورتيزول؟',
    },
    lung: {
      organ: 'الرئة',
      timeRange: '3:00 ص – 5:00 ص',
      headline: 'الأكسجة وتنقية الشعب الهوائية',
      modernPhysiology:
        'تصل حرارة الجسم لأدنى مستوى مع تراجع الميلاتونين، وتنشط حركة الأهداب التنفسية استعداداً للفجر.',
      tcmEnergetics:
        'تحكم الرئة طاقة التنفس وتوزع الطاقة الدفاعية (Wei Qi) للمناعة. الاستيقاظ المبكر يدعو لتنفس بطني هادئ.',
      supportiveAction: 'رطوبة غرفة نظيفة، تنفس حجابي بطيء عند الفجر وتدفئة الكتفين.',
      avoidAction: 'الهواء الجاف، التنفس الفموي أو التيارات الباردة.',
      acupoint: 'LU-9 (تاييوان) — ثنية المعصم من جهة الإبهام',
      emotionFocus: 'الصفاء الذهني والتنفس العميق',
      inquiryPrompt: 'ما دور مسار الرئة بين 3 و5 صباحاً في دعم المناعة والأكسجة؟',
    },
    'large-intestine': {
      organ: 'الأمعاء الغليظة',
      timeRange: '5:00 ص – 7:00 ص',
      headline: 'استجابة اليقظة الصباحية وحركة القولون',
      modernPhysiology:
        'يرفع الكورتيزول الصباحي الطبيعي اليقظة بنسبة كبيرة بالتزامن مع موجة الحركة الدودية للأمعاء.',
      tcmEnergetics:
        'يرتفع اليانغ لطرد الفضلات الأيضية قبل استقبال غذاء اليوم. شرب الماء الدافئ ينشط الإخراج بسلاسة.',
      supportiveAction: 'شرب كوب ماء دافئ عند الاستيقاظ والتعرض لضوء الفجر الطبيعي 10 دقائق.',
      avoidAction: 'المشروبات المثلجة على الريق أو شرب القهوة قبل الترطيب.',
      acupoint: 'LI-4 (هيغو) — ظهر اليد بين الإبهام والسبابة',
      emotionFocus: 'التخلي عن العبء والشعور بالخفة',
      inquiryPrompt: 'كيف يدعم شرب الماء الدافئ ومسار الأمعاء الغليظة (5-7 ص) توازن الكورتيزول والهضم؟',
    },
    stomach: {
      organ: 'المعدة',
      timeRange: '7:00 ص – 9:00 ص',
      headline: 'ذروة حمض المعدة وحساسية الأنسولين',
      modernPhysiology:
        'تبلغ كفاءة العصارة المعدية وحساسية العضلات للأنسولين أعلى مستوى صباحاً لامتصاص البروتين والمغذيات.',
      tcmEnergetics:
        'المعدة هي «بحر الحبوب والماء» وتحتاج إلى الدفء (37°م) لهضم الطعام دون إضعاف طاقة الطحال.',
      supportiveAction: 'إفطار دافئ غني بالبروتين (بيض، شوفان دافئ، مرق مغذي).',
      avoidAction: 'العصائر المثلجة، تخطي الإفطار تحت التوتر، أو الأكل بسرعة.',
      acupoint: 'ST-36 (زوسانلي) — أربع أصابع تحت الرضفة من الخارج',
      emotionFocus: 'الغذاء المتوازن والتركيز الهادئ',
      inquiryPrompt: 'لماذا تعد الفترة 7-9 صباحاً (مسار المعدة) الأنسب لإفطار دافئ وطاقة مستقرة؟',
    },
    spleen: {
      organ: 'الطحال',
      timeRange: '9:00 ص – 11:00 ص',
      headline: 'تحويل المغذيات وذروة التركيز الذهني',
      modernPhysiology:
        'تحول إنزيمات البنكرياس وجبة الإفطار إلى طاقة ATP مستمرة مع ذروة اليقظة الذهنية للعمل التحليلي.',
      tcmEnergetics:
        'يحول الطحال الغذاء إلى طاقة ودم نقي يغذي الدماغ. كثرة القلق والتفكير الزائد تستنزف طاقة الطحال.',
      supportiveAction: 'إنجاز المهام التحليلية العميقة، شاي دافئ بالزنجبيل، واستراحات حركة كل 50 دقيقة.',
      avoidAction: 'الوجبات السكرية السريعة أو الاجترار الفكري المستمر.',
      acupoint: 'SP-6 (سانيينجياو) — الجزء الداخلي للساق فوق الكاحل بأربع أصابع',
      emotionFocus: 'صفاء الفكر بعيداً عن القلق',
      inquiryPrompt: 'كيف يؤثر مسار الطحال (9-11 ص) على الطاقة بعد الإفطار وضبابية الدماغ؟',
    },
    heart: {
      organ: 'القلب',
      timeRange: '11:00 ص – 1:00 م',
      headline: 'ذروة الدورة الدموية والتوازن الاجتماعي',
      modernPhysiology:
        'تصل كفاءة ضخ القلب للذروة منتصف النهار، وتتحسن تقلبية معدل نبض القلب (HRV) عند تناول الغداء بهدوء.',
      tcmEnergetics:
        'يحتضن القلب الوعي والصفاء (Shen)، ويمثل ذروة اليانغ قبل التحول اللطيف نحو هدوء بعد الظهر.',
      supportiveAction: 'وجبة غداء دافئة ومتنوعة بعيداً عن الشاشات، مع مشي خفيف 10 دقائق.',
      avoidAction: 'الاجتماعات المتوترة أثناء الأكل أو الإفراط في الكافيين.',
      acupoint: 'HT-7 (شينمين) — ثنية المعصم الداخلية من جهة الخنصر',
      emotionFocus: 'البهجة الدافئة وطمأنينة القلب',
      inquiryPrompt: 'كيف يدعم احترام وقت غداء مسار القلب (11 ص-1 م) الهدوء النفسي وصحة القلب؟',
    },
    'small-intestine': {
      organ: 'الأمعاء الدقيقة',
      timeRange: '1:00 م – 3:00 م',
      headline: 'الامتصاص المعوي والفرز الغذائي',
      modernPhysiology:
        'تمتص الخملات المعوية الأحماض الأمينية والحديد والفيتامينات الذائبة في الدهون بهدوء نظير الودي.',
      tcmEnergetics:
        'تختص بـ«فصل النقي عن العكر» هضمياً وذهنياً، وهو وقت مثالي لترتيب الأولويات وشرب الماء.',
      supportiveAction: 'شرب ماء معتدل الحرارة والمشي 10 دقائق لاستقرار سكر الدم بعد الغداء.',
      avoidAction: 'الحلويات الدسمة أو القهوة المثلجة التي تبطئ الامتصاص.',
      acupoint: 'SI-3 (هوشي) — الحافة الخارجية لثنية كف اليد',
      emotionFocus: 'التمييز العقلي والوضوح',
      inquiryPrompt: 'لماذا يزداد الانتفاخ والخمول بعد الظهر بين 1 و3 مساءً (الأمعاء الدقيقة)؟',
    },
    bladder: {
      organ: 'المثانة',
      timeRange: '3:00 م – 5:00 م',
      headline: 'التوازن المائي الكلوي والنشاط الثاني',
      modernPhysiology:
        'ترتفع الاستجابة العصبية العضلية وتصفية الفضلات المائية مع تجدد موجة نشاط خفيفة عصراً.',
      tcmEnergetics:
        'أطول مسار على جانبي العمود الفقري. هبوط الطاقة الساعة 4 عصراً غالباً ما يشير لجفاف خفي وليس لنقص الكافيين.',
      supportiveAction: 'ترطيب بالأملاح المعدنية أو شاي أعشاب دافئ وتمارين إطالة للظهر.',
      avoidAction: 'الكافيين بعد الساعة 3 عصراً أو الوجبات المالحة المصنعة.',
      acupoint: 'BL-23 (شينشو) — أسفل الظهر على جانبي العمود الفقري',
      emotionFocus: 'الثبات المتوازن والترطيب',
      inquiryPrompt: 'لماذا يرتبط تعب الساعة 4 عصراً بالجفاف ومسار المثانة أكثر من الحاجة للكافيين؟',
    },
    kidney: {
      organ: 'الكلى',
      timeRange: '5:00 م – 7:00 م',
      headline: 'تهدئة الغدة الكظرية وتخزين الجوهر الحيوي',
      modernPhysiology:
        'ينخفض الكورتيزول المسائي تدريجياً وتنتقل الكلى والأوعية الدموية لوضع الاستشفاء المسائي.',
      tcmEnergetics:
        'تخزن الكلى الجوهر الحيوي (Jing) الداعم للعظام والكظر والغدة الدرقية. العشاء الدافئ الخفيف يعيد شحن المخزون.',
      supportiveAction: 'عشاء دافئ غني بالمعادن حوالي 6:30 م (خضار مطهوة، بروتين سهل الهضم).',
      avoidAction: 'الإجهاد البدني العنيف ليلاً أو العشاء الثقيل بعد 9 م.',
      acupoint: 'KD-3 (تايشي) — التجويف خلف عظمة الكاحل الداخلية',
      emotionFocus: 'السكينة العميقة والثقة الجسدية',
      inquiryPrompt: 'كيف يتكامل ترميم الكظر وطاقة الكلى (Jing) في فترة 5-7 مساءً؟',
    },
    pericardium: {
      organ: 'التامور (غشاء القلب)',
      timeRange: '7:00 م – 9:00 م',
      headline: 'تفعيل العصب المبهم والهدوء المسائي',
      modernPhysiology:
        'يبدأ إفراز الميلاتونين بين 8 و9 م عند خفض الإضاءة الزرقاء، مما يرفع نشاط الاسترخاء الليلي.',
      tcmEnergetics:
        'يحمي غلاف القلب الوعي من الإجهاد العاطفي. الدفء والصحبة الهادئة والقراءة تهدئ التوتر.',
      supportiveAction: 'إضاءة دافئة خافتة، شاي البابونج، قراءة مريحة أو تمدد لطيف.',
      avoidAction: 'تصفح الشاشات الساطعة، رسائل العمل المتوترة، أو الأكل المتأخر.',
      acupoint: 'PC-6 (نيغوان) — ثلاث أصابع تحت ثنية المعصم الداخلية',
      emotionFocus: 'الأمان العاطفي والهدوء الداخلي',
      inquiryPrompt: 'كيف يساعد تحفيز نقطة PC-6 وخفض الإضاءة (7-9 م) على نوم عميق؟',
    },
    'san-jiao': {
      organ: 'المسخن الثلاثي (San Jiao)',
      timeRange: '9:00 م – 11:00 م',
      headline: 'توازن الهرمونات وانخفاض حرارة الجسم',
      modernPhysiology:
        'تضبط الغدد الصماء إشارات الإصلاح الليلي وتنخفض الحرارة المركزية بنحو 1°م مع تدفئة الأطراف للدخول في النوم.',
      tcmEnergetics:
        'ينسق المسخن الثلاثي توازن السوائل والهرمونات بين الأجزاء الثلاثة للجسم. نقع القدمين بالماء الدافئ يسحب التوتر.',
      supportiveAction: 'حمام دافئ للقدمين، غرفة مظلمة وباردة والاستعداد للنوم قبل 10:45 م.',
      avoidAction: 'سطوع الشاشات ليلاً أو برودة القدمين أو التفكير في حل المشكلات.',
      acupoint: 'SJ-5 (وايغوان) — السطح الخارجي للساعد فوق المعصم بإصبعين',
      emotionFocus: 'التكامل والسكينة والاستسلام للراحة',
      inquiryPrompt: 'كيف يحسن انخفاض الحرارة الليلي ومسار المسخن الثلاثي (9-11 م) توازن الهرمونات؟',
    },
  },
};

export function localizeMeridian(window: MeridianWindow, language: string = 'en'): MeridianWindow & { elementLabel: string } {
  const short = (language || 'en').split('-')[0].toLowerCase();
  const elemDict = ELEMENT_LABELS[short] || ELEMENT_LABELS.en;
  const elementLabel = elemDict[window.element] || window.element;
  if (short !== 'fr' && short !== 'ar') {
    return { ...window, elementLabel };
  }
  const overrides = MERIDIAN_I18N[short][window.id] || {};
  return {
    ...window,
    ...overrides,
    elementLabel,
  };
}

export function getLocalizedOrganClock(language: string = 'en') {
  return TCM_ORGAN_CLOCK.map((m) => localizeMeridian(m, language));
}

export function getActiveMeridianInfo(now: Date = new Date(), language: string = 'en'): ActiveMeridianInfo {
  const hour = now.getHours();
  const minute = now.getMinutes();

  let currentIndex = 0;
  for (let i = 0; i < TCM_ORGAN_CLOCK.length; i++) {
    const w = TCM_ORGAN_CLOCK[i];
    if (w.startHour > w.endHour) {
      // Wrap midnight (23 to 01)
      if (hour >= w.startHour || hour < w.endHour) {
        currentIndex = i;
        break;
      }
    } else if (hour >= w.startHour && hour < w.endHour) {
      currentIndex = i;
      break;
    }
  }

  const current = localizeMeridian(TCM_ORGAN_CLOCK[currentIndex], language);
  const nextIndex = (currentIndex + 1) % TCM_ORGAN_CLOCK.length;
  const next = localizeMeridian(TCM_ORGAN_CLOCK[nextIndex], language);

  // Elapsed minutes in 120-minute window
  let elapsedMinutes = 0;
  if (current.startHour > current.endHour) {
    elapsedMinutes = hour >= current.startHour ? (hour - current.startHour) * 60 + minute : (24 - current.startHour + hour) * 60 + minute;
  } else {
    elapsedMinutes = (hour - current.startHour) * 60 + minute;
  }

  const minutesRemaining = Math.max(1, 120 - elapsedMinutes);
  const progressPercent = Math.min(100, Math.max(4, Math.round((elapsedMinutes / 120) * 100)));

  const shortLang = (language || 'en').split('-')[0].toLowerCase();
  const localeStr = shortLang === 'fr' ? 'fr-FR' : shortLang === 'ar' ? 'ar-TN' : 'en-US';
  const formattedTime = now.toLocaleTimeString(localeStr, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    current,
    currentIndex,
    next,
    minutesRemaining,
    progressPercent,
    formattedTime,
  };
}
